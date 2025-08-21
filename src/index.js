// This is the entry point of the application for handling video files.
// It initializes the application and sets up necessary configurations or imports.

import { VideoHandler } from './handlers/videoHandler.js';
import path from 'path';
import chalk from 'chalk';


const videoHandler = new VideoHandler();

async function main() {

  // Example with proper file object
  const videoFile = {
    name: 'baby_shower_1994.mp4',
    path: path.resolve('./dump/baby_shower_1994.mp4')
  };

  //Gets Array of file names
  const fileNames = await videoHandler.readDirectory('./dump');
  console.log("🚀 ~ fileNames:", fileNames);

  // Make Directories for each video file
  for (const fileName of fileNames) {
    
    console.log(chalk.green(`Processing file: ${fileName.name}`));
    
    // videoHandler.makeDirectory([fileName]);
    const {duration, splits} = await videoHandler.getVideoLength({ name: fileName.name, path: `./dump/${fileName.name}` }); // Durations are actually 1 second longer than the video length

    console.log(chalk.yellow(`Duration: ${duration} seconds | Splits: ${splits}`));
    
    const properFileName = fileName.name.replace('.mp4', '');

    for (let i = 0; i < splits; i++) {
      console.log(chalk.red(`Splitting Part ${i}`));
      const start = i * 1200; // 1 Second
      const end = Math.min((i + 1) * 1200, duration); // Ensure we don't exceed the video length
      console.log(chalk.blue(`Splitting video: ${fileName.name} from ${start} to ${end}`));
      console.log(chalk.blue(`Convert to format: ${videoHandler.convertToFormat(start)} to ${videoHandler.convertToFormat(end)}`));
      
      // Here you would call the splitVideo method to actually perform the split
      let creationDate = await videoHandler.getCreationDate({ name: fileName.name, path: `./dump/${fileName.name}` });
      console.log(`Old Creation Date for ${fileName.name}:`, creationDate);
      // Example: Add 20 minutes (1200 seconds) to the creation date for each split part
      creationDate = new Date(new Date(creationDate).getTime() - i * 60000);
      console.log('New Creation Date:', creationDate);
      await videoHandler.splitVideo(fileName, videoHandler.convertToFormat(start), '00:19:59', `./output/${properFileName}/${properFileName}_part_${i+1}.mp4`, creationDate.toISOString());
    }
  };
}
main();