const express = require("express");
const { spawn } = require("child_process");
const PORT = require("./utils");

const app = express();

app.get("/download", (req, res) => {
  const videoUrl = req.query.url;

  if (!videoUrl) {
    return res.status(400).json({ error: "Video URL is required" });
  }

  // Choose best format (merged mp4 preferred)
  // "-o -" = output to stdout
  const ytdlp = spawn("yt-dlp", [
    "-f",
    "bestvideo[ext=mp4]+bestaudio[ext=m4a]/mp4",
    "-o",
    "-",
    videoUrl,
  ]);

  // Set browser download headers
  res.setHeader("Content-Type", "video/mp4");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="youtube-video.mp4"`
  );

  // Pipe video to response
  ytdlp.stdout.pipe(res);

  // Handle errors from yt-dlp
  ytdlp.stderr.on("data", (data) => {
    console.error("yt-dlp log:", data.toString());
  });

  ytdlp.on("error", (err) => {
    console.error("Failed to start yt-dlp:", err);
    return res.status(500).json({ error: "Could not process video" });
  });

  ytdlp.on("close", (code) => {
    if (code !== 0) {
      console.log(`yt-dlp exited with code ${code}`);
    }
  });

  // If user cancels download → kill yt-dlp process
  req.on("close", () => {
    ytdlp.kill("SIGKILL");
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
