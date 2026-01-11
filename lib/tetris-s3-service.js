import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';

// This service manages the Tetris high scores file on S3.
export class TetrisS3Service {
  constructor() {
    this.bucketName = process.env.AWS_S3_BUCKET_NAME || 'kupmax-downloads';
    this.scoresKey = 'tetris/scores.json';
    this.s3Client = new S3Client({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });
    console.log('🔧 TetrisS3Service initialized');
  }

  // Get scores from S3
  async getScores() {
    const command = new GetObjectCommand({
      Bucket: this.bucketName,
      Key: this.scoresKey,
    });

    try {
      const response = await this.s3Client.send(command);
      const data = await response.Body.transformToString();
      return {
        success: true,
        scores: JSON.parse(data).scores || [],
      };
    } catch (error) {
      if (error.name === 'NoSuchKey' || error.name === 'NotFound') {
        // If the file doesn't exist, create it with an empty array
        console.log('Scores file not found, creating a new one.');
        try {
          await this.s3Client.send(new PutObjectCommand({
            Bucket: this.bucketName,
            Key: this.scoresKey,
            Body: JSON.stringify({ scores: [] }, null, 2),
            ContentType: 'application/json',
          }));
          return { success: true, scores: [] };
        } catch (creationError) {
          console.error('Failed to create new scores file:', creationError);
          const errorMessage = creationError instanceof Error ? creationError.message : JSON.stringify(creationError);
          return { success: false, error: `Failed to create scores file: ${errorMessage}` };
        }
      }
      console.error('Full error object in getScores from S3:', error);
      const errorMessage = error instanceof Error ? error.message : JSON.stringify(error);
      return { success: false, error: errorMessage || 'An unknown error occurred while fetching scores.' };
    }
  }

  // Add a new score and save to S3
  async addScore(newScore) {
    try {
      // Get current scores
      const getScoresResult = await this.getScores();
      if (!getScoresResult.success) {
        // Propagate the error from getScores
        return { success: false, error: `Failed to get current scores: ${getScoresResult.error}` };
      }
      const currentScores = [...getScoresResult.scores];

      // Add new score and sort
      currentScores.push(newScore);
      currentScores.sort((a, b) => b.score - a.score);

      // Keep only top 100 scores
      const updatedScores = currentScores.slice(0, 100);

      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: this.scoresKey,
        Body: JSON.stringify({ scores: updatedScores }, null, 2),
        ContentType: 'application/json',
      });

      await this.s3Client.send(command);
      return { success: true, scores: updatedScores };
    } catch (error) {
      console.error('Error adding score to S3:', error);
      const errorMessage = error instanceof Error ? error.message : JSON.stringify(error);
      return { success: false, error: errorMessage || 'An unknown error occurred while adding the score.' };
    }
  }
}

export default new TetrisS3Service();
