# LexiCount

LexiCount is a browser-based text analytics tool that counts words and other text statistics.

## Run with Live Server

Open `index.html` in VS Code, start the Live Server extension, and open the displayed local URL.

## Run with Docker

```powershell
docker build -t lexicount .
docker run -d -p 8080:80 --name my-website lexicount 
OR
docker run --rm -p 8080:80 lexicount
```

Open `http://localhost:8080`.