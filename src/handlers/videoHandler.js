import ffmpeg from 'fluent-ffmpeg';
import fs from 'fs';
import path from 'path';
import util from 'util';
import _ from 'lodash';
import chalk from 'chalk';

const readdir = util.promisify(fs.readdir);

export class VideoHandler {

  //Read Video Files in Dump Directory
  async readDirectory(directoryPath) {
    console.log(chalk.green(`Reading Directory: ${directoryPath}`));
    
    const fileNames = [];

    try {
      const files = await readdir(directoryPath);
      files.forEach(file => {
        console.log(chalk.green(`Found file: ${file}`));
        if(file.endsWith('.mp4')) {
          console.log(chalk.green(`Pushing file: ${file}`));
          fileNames.push({
            name: file,
            path: path.resolve(`./dump/${file}`) // Ensure full path is used
          })
        }
      });
    } catch (err) {
      console.error('Error reading directory:', err);
    }
    return fileNames
  }

  makeDirectory(fileNames) {
    fileNames.forEach(fileName => {
      // Ensure the output directory exists
      if (!fs.existsSync(`output/${fileName}`)) {
        console.log(chalk.green(`Making Directory for: ${fileName}`));
        const temp = _.replace(fileName, '.mp4', '');
        fs.mkdirSync(`output/${temp}`, { recursive: true });
      }
      else {
        console.log(chalk.yellow(`Directory already exists for: ${fileName}`));
      }
    });
  }

  async getVideoLength(file) {
    console.log(chalk.green(`Getting video length for: ${file.name}`));
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(file.path, (err, metadata) => {
        if (err) {
          console.error('Error getting video length:', err);
          reject(err);
          return;
        }
        const duration = Math.ceil(metadata.format.duration);
        // Duration is in seconds
        console.log(`🚀 ~ ${file.name} duration in seconds:`, duration);
        console.log(`🚀 ~ ${file.name} duration formatted:`, this.convertToFormat(duration));

        const splits = Math.ceil(duration / 1200); // 20 minutes = 1200 seconds
        console.log(`🚀 ~ ${file.name} splits:`, splits);
        // console.log(`Video length: ${hours}:${minutes}:${seconds < 10 ? '0' : ''}${seconds} (minutes:seconds)`);
        resolve({duration, splits});
      });
    });
  }

  convertToFormat(time){
    let hours = Math.floor(time / 3600);
    let minutes = Math.floor((time - (hours * 3600)) / 60);
    let seconds = Math.ceil(time % 60);
    return `${hours}:${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  }

  async getCreationDate(file) {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(file.path, (err, metadata) => {
      if (err) {
        console.error('Error extracting creation date:', err);
        reject(err);
        return;
      }
      // Try to get creation_time from format tags
      const tags = (metadata.format && metadata.format.tags) || {};
      const creationTime = tags.creation_time || null;
      console.log(`Creation Date for ${file.name}:`, creationTime);
      resolve(creationTime);
      });
    });
  }

  splitVideo(file, startTime, duration, outputPath, creationDate) {
  return new Promise((resolve, reject) => {
    const outputDir = path.dirname(outputPath);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    let command = ffmpeg(file.path)
      .setStartTime(startTime)
      .setDuration(duration)
      .outputOptions('-map_metadata 0'); // Copy all metadata

    if (creationDate) {
      command = command.outputOptions(`-metadata creation_time=${creationDate}`);
    }

    command
      .output(outputPath)
      .on('end', () => {
        console.log('Splitting finished!');
        resolve();
      })
      .on('error', (err) => {
        console.error('Error splitting video:', err);
        reject(err);
      })
      .run();
  });
}
}