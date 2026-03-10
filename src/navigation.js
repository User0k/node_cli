import * as fs from "fs/promises";
import path from "path";

export async function up(currentDir) {
  const parentDir = path.dirname(currentDir);

  if (parentDir !== currentDir) {
    console.log(parentDir);
    return parentDir;
  }

  return currentDir;
}

export async function cd(currentDir, target) {
  if (!target) {
    console.log("Operation failed");
    return currentDir;
  }

  const newDir = path.resolve(currentDir, target);

  try {
    const stat = await fs.stat(newDir);

    if (!stat.isDirectory()) {
      console.log("Operation failed");
      return currentDir;
    }

    console.log(newDir);
    return newDir;
  } catch {
    console.log("Operation failed");
    return currentDir;
  }
}

export async function ls(currentDir) {
  try {
    const entries = await fs.readdir(currentDir, { withFileTypes: true });
    const dirs = [];
    const files = [];

    for (const entry of entries) {
      if (entry.isDirectory()) {
        dirs.push(entry.name);
      } else {
        files.push(entry.name);
      }
    }

    dirs.sort((a, b) => a.localeCompare(b));
    files.sort((a, b) => a.localeCompare(b));

    for (const d of dirs) {
      console.log(`${d} [folder]`);
    }
    for (const f of files) {
      console.log(`${f} [file]`);
    }
  } catch {
    console.log("Operation failed");
  }
  return currentDir;
}
