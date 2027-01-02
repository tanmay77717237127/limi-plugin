#!/usr/bin/env node
// Joins clips and drawings into one film at 12 drawings a second. Needs ffmpeg, nothing else.
//   node join.mjs film.mp4 1.mp4@0.2-2.8 2.mp4 drawing.jpg@1.4 4.mp4 [--hold 1] [--fps 12]
//   clip@start-end uses part of a clip (seconds). picture@seconds holds a drawing still, with no sound.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const fail = (message) => {
  console.error(message);
  process.exit(1);
};
const number = (text, what) => {
  const value = Number(text);
  if (text === "" || !Number.isFinite(value) || value < 0) fail(`${what} must be a number of seconds, not "${text}"`);
  return value;
};

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const at = args.indexOf(name);
  return at < 0 ? fallback : number(args.splice(at, 2)[1] ?? "", name);
};
const hold = option("--hold", 1);
const fps = option("--fps", 12);
const [out, ...parts] = args;
if (!out || !parts.length || fps < 1) fail("Use: node join.mjs film.mp4 1.mp4 2.mp4@0.2-2.5 drawing.jpg@1.4 [--hold 1] [--fps 12]");
if (!/\.mp4$/i.test(out)) fail("The first name is the film to make, and it must end in .mp4");

const run = (program, list) => {
  try {
    return execFileSync(program, list, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (error) {
    return fail(error.code === "ENOENT" ? `${program} isn't installed. Get it at https://ffmpeg.org/download.html` : `${program} stopped: ${String(error.stderr).trim().split("\n").slice(-3).join("\n")}`);
  }
};
const look = (file) => JSON.parse(run("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,width,height:format=duration", "-of", "json", file]));

const shots = parts.map((part) => {
  const at = existsSync(part) ? -1 : part.lastIndexOf("@");
  const file = at < 0 ? part : part.slice(0, at);
  const time = at < 0 ? "" : part.slice(at + 1);
  if (!existsSync(file)) fail(`Can't find ${file}`);
  if (resolve(file) === resolve(out)) fail("The film can't have the same name as one of its clips");
  const info = look(file);
  const video = info.streams.find((stream) => stream.codec_type === "video");
  if (!video) fail(`${file} has no picture in it`);
  const sound = info.streams.some((stream) => stream.codec_type === "audio");
  if (/\.(jpe?g|png|webp)$/i.test(file)) return { file, still: true, start: 0, length: time ? number(time, file) : 1.4, sound: false, video };
  const [start, end] = time ? time.split("-") : ["0", info.format.duration];
  const from = number(start, file);
  const to = Math.min(number(end ?? "", file), Number(info.format.duration));
  if (to - from < 0.1) fail(`${file}: nothing between ${start} and ${end}. The clip is ${Number(info.format.duration).toFixed(1)} seconds long`);
  return { file, still: false, start: from, length: to - from, sound, video };
});

// The first clip sets the size; everything else is fitted to it.
const { width, height } = (shots.find((shot) => !shot.still) ?? shots[0]).video;
const [w, h] = [width, height].map((side) => side - (side % 2));
const folder = mkdtempSync(join(tmpdir(), "hand-drawn-"));
process.on("exit", () => rmSync(folder, { recursive: true, force: true }));
const list = shots.map((shot, i) => {
  const last = i === shots.length - 1 ? hold : 0;
  const total = shot.length + last;
  const file = join(folder, `${i}.mov`);
  const input = shot.still ? ["-loop", "1", "-t", String(shot.length), "-i", shot.file] : ["-ss", String(shot.start), "-t", String(shot.length), "-i", shot.file];
  const fade = `afade=t=in:d=0.05,afade=t=out:st=${Math.max(0, shot.length - 0.15).toFixed(3)}:d=0.15`;
  run("ffmpeg", ["-v", "error", "-y", ...input, "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
    "-vf", `scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},setsar=1,fps=${fps},tpad=stop_mode=clone:stop_duration=${last + 1},fps=24,format=yuv420p`,
    "-af", shot.sound ? `${fade},loudnorm=I=-20:TP=-2,aresample=48000,apad` : "anull",
    "-map", "0:v:0", "-map", shot.sound ? "0:a:0" : "1:a", "-t", total.toFixed(3), "-c:v", "libx264", "-crf", "14", "-c:a", "pcm_s16le", "-ac", "2", file]);
  return `file '${file.replace(/\\/g, "/")}'`;
});
writeFileSync(join(folder, "list.txt"), list.join("\n"));
run("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", join(folder, "list.txt"), "-c:v", "libx264", "-preset", "slow", "-crf", "19", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", out]);
const sheet = out.replace(/\.mp4$/i, "-sheet.jpg");
const seconds = Number(look(out).format.duration);
const columns = 6;
const rows = Math.max(1, Math.ceil((seconds * 2) / columns));
run("ffmpeg", ["-v", "error", "-y", "-i", out, "-vf", `fps=2,scale=200:-2,tile=${columns}x${rows}`, "-frames:v", "1", sheet]);
console.log(`${out}: ${seconds.toFixed(1)} seconds, ${w} x ${h}, ${fps} drawings a second\n${sheet}: two pictures for every second, to check it`);
