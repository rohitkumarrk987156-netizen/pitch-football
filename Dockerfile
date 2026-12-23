FROM python:3.12-slim
WORKDIR /app
COPY server.py app.js index.html style.css player.png modules.js pdf.js jsPDF-license.txt ./
RUN mkdir /data && chown 10001:10001 /data
USER 10001
ENV DB_PATH=/data/pitch.db PORT=8080
EXPOSE 8080
CMD ["python","-u","server.py"]
