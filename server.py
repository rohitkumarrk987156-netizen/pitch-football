"""PITCH football training application. Only the listed public files are served."""
import os, time
import datetime, hashlib, hmac, json, secrets, sqlite3, webbrowser, math
from pathlib import Path
from http.server import BaseHTTPRequestHandler, HTTPServer

ROOT = Path(__file__).resolve().parent
public_origin = os.environ.get('PUBLIC_ORIGIN','').rstrip('/')
if public_origin and not public_origin.startswith('https://'):
    raise RuntimeError('Set PUBLIC_ORIGIN to the external HTTPS origin.')
db = sqlite3.connect(os.environ.get('DB_PATH',str(ROOT / 'pitch.db')))
db.execute('PRAGMA foreign_keys=ON')
db.executescript("""
CREATE TABLE IF NOT EXISTS players(
 id INTEGER PRIMARY KEY, email TEXT UNIQUE, salt TEXT, digest TEXT,
 name TEXT, position TEXT, age TEXT DEFAULT 'Adult', code TEXT UNIQUE, coach INTEGER REFERENCES players(id), 
 assignment TEXT DEFAULT '', feedback TEXT DEFAULT '', tactical INTEGER, social INTEGER, board TEXT);
CREATE TABLE IF NOT EXISTS plans(
 player INTEGER REFERENCES players(id), kind TEXT, content TEXT, PRIMARY KEY(player,kind));
CREATE TABLE IF NOT EXISTS tests(
 player INTEGER REFERENCES players(id), day TEXT, k INTEGER, result REAL, attempts INTEGER,
 verifier INTEGER REFERENCES players(id), PRIMARY KEY(player,day,k));
""")
tokens = {}

def digest(password, salt):
    return hashlib.pbkdf2_hmac('sha256',password.encode(),bytes.fromhex(salt),600000).hex()

def check(valid, message):
    if not valid:
        raise ValueError(message)

def register(d):
    salt = secrets.token_hex(16)
    code=secrets.token_hex(5).upper() if d['position']=='Coach' else None
    with db:
        return db.execute("INSERT INTO players(email,salt,digest,name,position,age,code) VALUES(?,?,?,?,?,?,?)",
            (d['email'],salt,digest(d['password'],salt),d['name'],d['position'],d.get('age','Adult'),code)).lastrowid

def write_test(uid,day,k,v,n=None):
    dt=datetime.date.fromisoformat(day)
    check(day==dt.isoformat() and dt<=datetime.date.today(),'Check date.')
    check(type(k)==int and 0<=k<10 and type(v) in (int,float),'Invalid test')
    lo,hi=[(3,60),(50,4500),(3,60),(10,400),(0,20),(0,20),(4,180),(0,10000),(0,500),(0,500)][k]
    check(lo<=v<=hi and (k in (0,2,6) or int(v)==v),'Outside input limits. Recheck the result and units.')
    if k>=8:
        check(type(n)==int and 1<=n<=500 and v<=n,'Check successful and total attempts.')
    else:
        n=20 if k in (4,5) else None
    db.execute("INSERT OR REPLACE INTO tests VALUES(?,?,?,?,?,NULL)",(uid,day,k,v,n))

def summary(uid):
    name,pos,age,task,note,tac,soc=db.execute("SELECT name,position,age,assignment,feedback,tactical,social FROM players WHERE id=?",(uid,)).fetchone()
    results=db.execute("SELECT day,k,result,attempts,verifier IS NOT NULL FROM tests WHERE player=? ORDER BY day,k",(uid,)).fetchall()
    return dict(id=uid,name=name,position=pos,age=age,task=task,note=note,tac=tac,soc=soc,tests=results)

def state(uid):
    code,coach,board=db.execute('SELECT code,coach,board FROM players WHERE id=?',(uid,)).fetchone()
    ans=summary(uid)
    ans.update(code=code,board=json.loads(board) if board else None,
        plans={k:json.loads(v) for k,v in db.execute('SELECT kind,content FROM plans WHERE player=?',(uid,))})
    if code:
        ans['team']=[summary(i) for i, in db.execute('SELECT id FROM players WHERE coach=? ORDER BY id',(uid,))]
    if coach:
        ans['coach']=db.execute('SELECT name FROM players WHERE id=?',(coach,)).fetchone()[0]
    return ans

def team_action(uid,op,d):
    if op in ('join','leave'):
        check(not db.execute('SELECT code FROM players WHERE id=?',(uid,)).fetchone()[0],'Player account required.')
        coach=None
        if op=='join':
            row=db.execute('SELECT id FROM players WHERE code=?',(d['code'].strip().upper(),)).fetchone()
            check(row,'Unknown team code.')
            coach=row[0]
        db.execute("UPDATE players SET coach=?,assignment='',feedback='',tactical=NULL,social=NULL WHERE id=?",(coach,uid))
        db.execute("UPDATE tests SET verifier=NULL WHERE player=?",(uid,))
        return
    pid=d['pid']
    check(db.execute("SELECT 1 FROM players WHERE id=? AND coach=?",(pid,uid)).fetchone(),'Assigned coach required.')
    if op=='review':
        check(all(type(d[k])==str and len(d[k])<=350 for k in ('task','note')),'Maximum 350 characters.')
        check(all(d[k] in (None,1,2,3,4,5) for k in ('tac','soc')),'Check assessment.')
        db.execute('UPDATE players SET assignment=?,feedback=?,tactical=?,social=? WHERE id=?',(d['task'],d['note'],d['tac'],d['soc'],pid))
    else:
        cur=db.execute('UPDATE tests SET verifier=? WHERE player=? AND day=? AND k=? AND result=? AND attempts IS ?',
            (uid if d['approved'] else None,pid,d['day'],d['k'],d['v'],d['n']))
        check(cur.rowcount==1,'Result changed. Refresh and review again.')

class Handler(BaseHTTPRequestHandler):
    def send_data(self,data,mime='application/json',status=200,cookie=None):
        self.send_response(status)
        self.send_header('Content-Type',mime)
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('X-Content-Type-Options','nosniff')
        if cookie is not None:
            self.send_header('Set-Cookie','pitch='+cookie+'; HttpOnly; SameSite=Strict; Path=/'+('; Secure' if public_origin else ''))
        self.end_headers()
        self.wfile.write(data)

    def setup(self):
        super().setup()
        self.connection.settimeout(10)

    def do_GET(self):
        mime = {'/pdf.js':'text/javascript','/modules.js':'text/javascript','/player.png':'image/png','/':'text/html','/app.js':'text/javascript','/style.css':'text/css'}.get(self.path)
        if not mime:
            return self.send_error(404)
        self.send_data((ROOT / (self.path[1:] or 'index.html')).read_bytes(),mime+'; charset=utf-8')

    def do_POST(self):
        try:
            check(self.headers.get('Origin')==(public_origin or 'http://'+host),'Use the local URL printed in the terminal.')
            check(self.headers.get('Content-Type')=='application/json','JSON required')
            size=int(self.headers['Content-Length'])
            check(0<size<8192,'Invalid request')
            d=json.loads(self.rfile.read(size))
            op=self.path[1:]
            token=dict(p.strip().split('=',1) for p in self.headers.get('Cookie','').split(';') if '=' in p).get('pitch')
            now=time.monotonic()
            for t in list(tokens):
                if tokens[t][1]<now:
                    tokens.pop(t)
            uid=tokens.get(token,(None,0))[0]
            cookie=None
            if op in ('register','profile'):
                check(1<=len(d['name'].strip())<=40 and d['position'] in 'GK CB LB RB LWB RWB CDM CM CAM LM RM LW RW CF ST Coach'.split() and d['age'] in ('Youth','Adult'),'Check your profile.')
            if op in ('register','login'):
                check('@' in d['email'] and len(d['email'])<=120 and len(d['password'])>=8,'Check email and password (8+ characters).')
                if op=='register':
                    uid=register(d)
                else:
                    row=db.execute('SELECT id,salt,digest FROM players WHERE email=?',(d['email'],)).fetchone()
                    check(row and hmac.compare_digest(row[2],digest(d['password'],row[1])),'Incorrect email or password.')
                    uid=row[0]
                tokens.pop(token,None)
                cookie=secrets.token_hex(32)
                tokens[cookie]=(uid,now+28800)
            elif op=='logout':
                tokens.pop(token,None)
                uid=None
                cookie=''
            elif op!='state':
                check(uid,'Sign in again.')
                with db:
                    if op=='profile':
                        old=db.execute('SELECT position FROM players WHERE id=?',(uid,)).fetchone()[0]
                        check((old=='Coach')==(d['position']=='Coach'),'Cannot change account role.')
                        db.execute('UPDATE players SET name=?,position=?,age=? WHERE id=?',(d['name'],d['position'],d['age'],uid))
                    elif op in ('join','leave','review','verify'):
                        team_action(uid,op,d)
                    elif op=='board':
                        b=d['board']
                        check(isinstance(b,dict) and len(json.dumps(b))<5500,'Invalid board.')
                        db.execute('UPDATE players SET board=? WHERE id=?',(json.dumps(b),uid))
                    elif op=='plan':
                        check(d['kind'] in ('training','diet') and len(d['items'])==7 and all(isinstance(x,str) and len(x)<=160 for x in d['items']),'Check plan.')
                        db.execute('INSERT OR REPLACE INTO plans VALUES(?,?,?)',(uid,d['kind'],json.dumps(d['items'])))
                    elif op=='delete':
                        for k in (0,1,4):
                            db.execute('DELETE FROM tests WHERE player=? AND day=? AND k=?',(uid,d['day'],k))
                    elif op=='remove':
                        db.execute('DELETE FROM tests WHERE player=? AND day=? AND k=?',(uid,d['day'],d['k']))
                    elif op=='test':
                        write_test(uid,d['day'],d['k'],d['v'],d.get('n'))
                    elif op=='record':
                        day,t,h,m=d['row']
                        for k,v in [(0,t),(4,h),(1,m)]:
                            write_test(uid,day,k,v)
                    else:
                        raise ValueError('Unknown request')
            self.send_data(json.dumps(state(uid) if uid else None).encode(),cookie=cookie)
        except sqlite3.IntegrityError:
            self.send_data(b'"Email already registered."',status=400)
        except (TypeError,ValueError,KeyError,AttributeError,OverflowError) as e:
            self.send_data(json.dumps(str(e)).encode(),status=400)

if __name__=='__main__':
    server=HTTPServer(('0.0.0.0' if public_origin else '127.0.0.1',int(os.environ.get('PORT','8080')) if public_origin else 0),Handler)
    host='127.0.0.1:'+str(server.server_port)
    print('Open http://'+host+' in Chrome. Keep this window open. Ctrl+C stops the server.',flush=True)
    if not public_origin: webbrowser.open('http://'+host)
    server.serve_forever()
