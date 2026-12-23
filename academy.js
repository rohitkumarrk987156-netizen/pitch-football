const clips=[["How to Shoot with the Instep Tutorial /Full Instep, Shoot like a Pro with Power - YouTube","lYOTWYNGRAs"],["Inside of the foot shot | Soccer - YouTube","KXB0ffI65Bk"],["How to Shoot with the Outside of the Foot Tutorial /Trivela - YouTube","2_ORm8AWSnE"],["Learn The Chip Shot | How To Chip The Goalkeeper Tutorial For Footballers - YouTube","0rIJidPAzLM"],["How to Hit a Finesse Shot in Soccer | Basic Tutorial - YouTube","CHXLf0zgmIE"],["How To Volley A Soccer Ball - Soccer Volley Technique - YouTube","zWR6f4p4a-U"],["Soccer Shooting Technique Tutorial - How To Half Volley - YouTube","g_TWT80MHsY"],["How to shoot a KNUCKLEBALL in football/soccer | Tutorial | HD - YouTube","xAK7ADv2PbU"],["How To Bicycle Kick Like A Pro | Bicycle Kick Tutorial Step By Step | PRSOCCERART - YouTube","4KVgVbKFgow"],["How To Do The Scissor Kick In Soccer Football - YouTube","RLy1-UaiDl0"],["LEARN HOW TO RABONA | Learn Basic Football Skills - YouTube","Zfxq6xLTztw"],["How to Backheel | Football - YouTube","ZQ1Wj7JTcc8"],["Soccer shooting exercise | The toe poke drill | Nike Academy - YouTube","De-7ZUJgEWg"],["Learn how to MASTER First-Time Finishing - YouTube","BEliKhtWNWo"],["Learn EASY but EFFECTIVE Body Feint - YouTube","99UbSJv4oII"],["How to do a Step Over in Soccer - Online Soccer Academy - YouTube","gDKEGZlNDSQ"],["How To: Learn The Double \"StepOver\" Move For Soccer Players - YouTube","frw9Q-DCk8U"],["Rainbow Flick Soccer Trick - Tutorial - YouTube","oaccrBga4Xg"],["Elastico beginner tutorial | learn the flip-flap - YouTube","1_D_U-T8b_M"],["How to Do the Reverse Elastico | Step-by-Step Football Tutorial #Ronaldhinio - YouTube","EhcMfr7KYxE"],["Soccer Skills: The Roulette Turn | Football - YouTube","qZd95Njgbbg"],["Beat every defender with this football skill | Learn La Croqueta - YouTube","DH46nA2B1fo"],["HOW TO NUTMEG | Learn these important football skills - YouTube","mVxzTF8QTEs"],["How to Do the Cruyff Turn (Easy Step-by-Step Tutorial) - YouTube","38x0VQyu0q8"],["Soccer Skills: The Drag-Back | Football - YouTube","aWu1bo1BccM"],["Edgar Davids Heel Flick (Tutorial) :: Freestyle Football / Soccer - YouTube","68Uusd3dmpM"],["How To Do A Fake Shot In Football - YouTube","YOFOgPpCEA0"],["'L' Turn (Step By Step Guide) - YouTube","zUOTCrb6eDI"],["How to Do a Pull Back V | Soccer Skills - YouTube","uCz9FZu-GCw"],["Quick Ball Rolls (Tutorial) :: Football / Soccer Dribble - YouTube","WLilq_Xy-94"],["Sombrero Flick Tutorial - YouTube","Q4OAAn1zJvY"],["How To Score Penalties In Soccer (Penalty Kick Technique Guide) - YouTube","bw8mfpRYU-w"],["The Perfect Penalty Technique… (According to Science) - YouTube","G3cUqtq9eDc"],["Penalty fundamentals","0tsjekQYG5Q"],["Penalty fundamentals","0tsjekQYG5Q"],["Football/Soccer Penalty Tutorial | How to Shoot Penalty in Soccer/Football always (HINDI) - YouTube","nysYmxGB73I"],["Penalty Kick - How to take a Penalty Kick - Online Soccer Academy - YouTube","JnjEcbLe0Cc"],["Learn to take free kicks with spin - How to take free kicks with curve - YouTube","nMWC8L0rqAA"],["How to Kick with Power in Football/Soccer (Strong Kick with Instep) - Football Videos & Skills - YouTube","fnurUqYEnOI"],["Dipping top spin free kick tutorial - YouTube","tavdXX_Srcg"],["Learn to Shoot Free Kicks with a Barrier in a Match - How to Hit the Ball with a Barrier (Tutoria... - YouTube","YtZa1hbNnkc"],["How to score an INDIRECT FREE-KICK! - YouTube","Zq7rXH990m4"],["How to Make a Short Pass | Soccer - YouTube","I_amAHyuutA"],["How To Do Long Passes In Soccer (Perfect Passing Technique) - YouTube","RAQ6yCh0RQM"],["Become an assist machine | Through ball tutorial - YouTube","Wcee52kwWjg"],["Lofted Pass Tutorial: Step By Step Guide To Mastering Lofted Passes | Individual Football Drill - YouTube","BZYfEinNYcc"],["Why ALL Players SHOULD Master The Driven Pass - YouTube","Jn0OcC2wNK4"],["Soccer Passing - One Touch - YouTube","zbELd5LI954"],["How to do a backheel pass | Soccer - YouTube","l1g-RmVD6mA"],["NO-LOOK PASS TUTORIAL | Learn football skills - YouTube","JHRXwBXA1eU"],["Switch of Play Passing Drill | Football Coaching | What It Takes - YouTube","5lYvdlhTWrA"],["How To Intercept Every Pass | Soccer Defending Drill - YouTube","VfEUyqtElBk"],["How to defend and mark in soccer ⚽️ - YouTube","BfC0beCtRcg"],["Goalkeeper Training: How To Catch A Soccer Ball - YouTube","Ou07hNPgKdU"]]
const groups=[
 ['Shooting','Ball, goal and two target markers','Finish inside the chosen zone','Do not lean back or chase maximum power.'],
 ['Dribbling','Ball, cone and exit gate','Exit through the gate with possession','Keep the exit touch within one stride.'],
 ['Penalties','Ball, marked goal and penalty spot','Hit the nominated zone with a legal kick','Keep the final kicking action continuous.'],
 ['Free kicks','Ball, markers and a foam wall','Reach the designated target','Use a clear lane without people in the line of fire.'],
 ['Passing','Ball, partner and two cones','Reach the receiver through the gate','Check the receiver before the ball arrives.'],
 ['First touch','Ball, wall and a marked square','Keep the next touch in the square','Relax the receiving foot.'],
 ['Defending','Partner, ball and cones','Delay progression or regain possession legally','Stay on your feet and avoid contact.'],
 ['Goalkeeping','Ball, coach and a clear soft surface','Secure the feed or redirect it safely','Practise on suitable ground with a coach.'],
 ['Restarts','Ball, boundary marker and partner','Deliver a legal restart into the zone','Set up at the correct restart point.'],
 ['Tactics','Three markers and a partner','Identify the open option before receiving','Scan again when the picture changes.'],
 ['Conditioning','Flat lane, cones and timer','Complete the route under control','Use a comfortable pace. Stop if unwell.']
]
const lessons=[]
function add(group,list){list.trim().split('\n').forEach(line=>{
 let [name,id,cues]=line.split('|')
 lessons.push({name,group,cues:cues.split(';'),video:id.length===11?id:clips[+id][1]})
})}
add(0,`
Instep shot|0|Point the plant foot at the target;Lock the ankle and strike with the laces
Inside-foot finish|1|Open the hips to face the corner;Guide the middle of the ball with the inside foot
Outside-foot shot|2|Approach slightly across the ball;Use the outside edge to guide it away
Chip shot|3|Pick a landing patch behind a marker;Lift under the ball with a short swing
Finesse shot|4|Open the body to the far post;Brush the side of the ball with the instep
Power shot|_jbI6PuiSyo|Shorten the last step;Keep the ankle firm through central contact
Volley|5|Read a gentle falling feed;Meet the ball before it bounces
Half volley|6|Watch the first bounce;Strike as the ball begins to rise
Knuckleball|7|Set the valve facing you for a reference;Strike centrally with a short follow-through
Bicycle kick|8|Study the contact point in the video;Rehearse positioning on the ground without attempting an overhead kick
Scissor kick|9|Watch the side-on approach;Walk through the approach without jumping
Rabona|10|Set the ball outside the standing leg;Rehearse a gentle crossed-leg pass first
Backheel finish|11|Look behind before receiving;Redirect a slow roll with the heel
Trivela|2|Pick a curved path around a cone;Brush across the ball with the outside of the boot
Toe poke|12|Bring the ball within a short stride;Use a short toe contact without a backswing
Header|D_i_kHxu94k|Study the flight and timing in the video;Practise moving under a tossed ball and catch it instead of heading
First-time finish|13|Scan the goal before the feed;Redirect the pass with one touch`)
add(1,`
Close control|UYQuOdz2nP8|Move through a narrow lane;Alternate small inside and outside touches
Body feint|14|Drop one shoulder toward the cone;Exit quickly on the other side
Step over|15|Circle the ball with one foot;Push out with the opposite foot
Double step over|16|Circle once on each side;Accelerate after the second circle
Rainbow flick|17|Study the heel lift in open space;Rehearse the ball pinch without jumping
Elastico|18|Push out with the outside foot;Snap inside in one motion
Reverse elastico|19|Draw inward with the inside foot;Change direction with the outside edge
Roulette|20|Stop with the sole and turn;Roll away with the other sole
La Croqueta|21|Shift the ball across your body;Use the opposite foot to exit forward
Nutmeg|22|Set up a narrow gate as a defender;Push through and recover around its side
Cruyff turn|23|Shape to cross;Pull behind the standing leg and turn away
Drag back|24|Stop under the sole;Pull back and turn into space
Heel-to-heel flick|25|Place one foot ahead of the ball;Use a light backward flick onto the other foot
Fake shot|26|Begin a shooting motion;Cut across the ball before contact
L-turn|27|Pull back with the sole;Push sideways behind your standing leg
V-pull|28|Drag the ball toward you;Push diagonally out to form a V
Ball roll|29|Place the sole lightly on top;Roll across the body and move after it
Sombrero flick|30|Read a slow bouncing feed;Lift gently over an empty marker and turn`)
add(2,`
Placement penalty|31|Select one corner early;Pass firmly into that zone
Power penalty|32|Use a consistent approach;Drive through the centre of the ball
Panenka|UznJ94BHkYY|Set a central landing zone;Use a soft lift with the front of the boot
Stutter-step penalty|33|Change rhythm only during the run-up;Never feint the kick once the run-up ends
No-look penalty|34|Choose the target before the approach;Keep eyes on ball contact rather than the corner
Delayed approach|35|Vary the run-up speed;Complete the strike without a final feint
Low corner penalty|36|Aim inside the bottom corner;Keep the chest above the strike`)
add(3,`
Curling free kick|37|Choose a line around the wall;Brush around the side with a curved swing
Knuckleball free kick|7|Align behind the ball;Make brief central contact to reduce spin
Power free kick|38|Identify a gap beside the wall;Strike with firm laces through the centre
Dipping free kick|39|Choose a landing spot beyond the barrier;Practise brushing up for topspin
Under the wall|40|Mark a low gap beneath a foam obstacle;Drive low through the opening
Indirect free kick|41|Signal the short pass to a partner;Finish after the first player moves the ball`)
add(4,`
Short pass|42|Face a nearby gate;Cushion through the middle with the inside foot
Long pass|43|Scan the far target;Drive through the lower half with a full swing
Through ball|44|Spot the lane before the run;Lead the receiver into open space
Lofted pass|45|Choose a landing square;Lift the ball over a low marker
Driven pass|46|Set the ball slightly forward;Send a firm low pass with the laces
One-touch pass|47|Open the hips before receiving;Redirect the incoming ball immediately
Backheel pass|48|Check the trail runner;Redirect gently behind you with the heel
No-look pass|49|Scan the passing lane first;Face a decoy while passing into the checked lane
Cross|6YBHbMFMH5g|Check the central run;Deliver from the flank into the target area
Switch of play|50|Scan the weak side;Receive across the body and pass to the far wing`)
add(5,`
First touch|Z5_-hV5oc1s|Receive a wall pass;Direct the first touch into the marked square
Trapping|_7UfIFjce5Q|Move behind the ball;Withdraw the receiving foot to absorb pace
Juggling|SzZ7Ecql-sg|Drop the ball to one foot;Lift vertically and catch after a controlled touch`)
add(6,`
Standing tackle|WnJRUuvakWM|Delay the attacker;Step toward a loose ball without lunging
Interception|51|Watch the passing angle;Move into the lane before the receiver
Marking|52|Stay goal side;Adjust to see the ball and runner together`)
add(7,`
Diving preparation|jChLI48pApI|Adopt a balanced set position;Use low feeds within reach before any supervised dive
Catching|53|Move in line with a soft feed;Receive with both hands and secure it
Reflex saves|9tCjNLA1qeY|Start with hands ready;React to a gentle feed on either side`)
add(8,`
Corner kick|efdxdNxqBQI|Set the ball in the corner area;Aim for a nominated near or far zone
Throw-in|cbRRKSB9L1M|Face the field with both feet grounded on or outside the line;Bring the ball from behind and over your head with both hands`)
add(9,`
Positioning|rhSxSFtyw0A|Move off the marker into a passing lane;Receive with an open body
Tactical awareness|JfBKk3HT4J4|Check both shoulders;Call the free gate before the pass arrives`)
add(10,`
Speed and agility|hLoTrh2s46E|Use a short marked lane;Slow down before changing direction
Stamina and fitness|uE15A4qom20|Use a measured loop at a conversational pace;Log distance for equal time blocks`)
let lessonId=0,level=0,topic=0
const levels=['Beginner','Intermediate','Advanced']
function academy(){
 const l=lessons[lessonId],g=groups[l.group],key=lessonId+'-'+level,done=player.done.includes(key)
 const study=['Bicycle kick','Scissor kick','Header','Rainbow flick'].includes(l.name)
 const vid=level===0&&l.name==='Instep shot'?'d0UTiI64ohg':l.video
 const goal=study?'Identify the cue correctly on replay':g[2]
 return `<div class="row"><h1>Skills academy</h1><b>${player.done.length} / ${lessons.length*3} levels complete</b></div>
 <section class="row"><select aria-label="Category" onchange="topic=+this.value;lessonId=lessons.findIndex(l=>l.group===topic);render()">${groups.map(([n],i)=>opt(n,i,topic)).join('')}</select>
 <select aria-label="Skill" onchange="lessonId=+this.value;render()">${lessons.map((x,i)=>x.group===topic?opt(x.name,i,lessonId):'').join('')}</select>
 <nav>${levels.map((x,i)=>btn(x,'level='+i+';render()',level===i?'lime':'mode')).join('')}</nav></section>
 <div class="split"><section><small class="tag">${g[0]} / ${levels[level]}</small><h2>${l.name}</h2>
 <ol>${l.cues.map(x=>'<li>'+x+'</li>').join('')}<li>${(study?['Pause and identify the setup.','Compare the preparation and contact frames.','Explain the timing and demonstrate only the footwork.']:['Walk through slowly using one fixed target.','Alternate directions or targets after each attempt.','Have a partner call a safe target just before each attempt.'])[level]}</li></ol>
 <aside>${study?'Video study only. No aerial attempts or head contact.':g[1]}<br>${goal} · aim for ${[3,4,5][level]} of 5 ${study?'reviews':'attempts'}.<br>Watch for mistakes · ${g[3]}</aside>
 ${btn(done?'Undo completion':'Mark complete',"api('lesson',{lesson:lessonId,level,done:"+(!done)+"})",'lime')}
 <p>${levels.map((x,j)=>(player.done.includes(lessonId+'-'+j)?'✓ ':'○ ')+x).join(' · ')}</p>
 </section><section><h2>YouTube tutorial</h2><p>${['Stutter-step penalty','No-look penalty','Delayed approach','Under the wall','Reflex saves','Positioning','Trapping','Heel-to-heel flick'].includes(l.name)?'Related fundamentals':'Technique reference'} · Same clip may support multiple levels.</p>
 <div class="watch" id="watch">${btn('▶ Load tutorial',"playClip('"+vid+"')",'lime')}</div>
 <p><a href="https://www.youtube.com/watch?v=${vid}" target="_blank" rel="noopener">Watch on YouTube ↗</a></p>
 <a href="https://www.youtube.com/results?search_query=${encodeURIComponent(l.name+' football tutorial Hindi '+levels[level])}" target="_blank" rel="noopener">Find Hindi lessons ↗</a><p><small>Loading the player connects to YouTube. If a clip is unavailable, use the links above.</small></p></section></div>`
}
function playClip(id){$('#watch').innerHTML='<iframe title="Training video" src="https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>'}
