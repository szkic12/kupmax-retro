import fs from 'fs/promises';
import path from 'path';

// Define the path to the data file
const dataFilePath = path.join(process.cwd(), 'data', 'forum.json');

// Helper function to read the data
async function readData() {
  const fileContent = await fs.readFile(dataFilePath, 'utf-8');
  return JSON.parse(fileContent);
}

// Helper function to write the data
async function writeData(data) {
  await fs.writeFile(dataFilePath, JSON.stringify(data, null, 2));
}

export default async function handler(req, res) {
  const { id } = req.query;

  // We only handle DELETE requests on this endpoint
  if (req.method !== 'DELETE') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  }

  try {
    const data = await readData();

    // Find the index of the post to delete
    const postIndex = data.posts.findIndex(p => p.id === id);

    // If post doesn't exist, return 404
    if (postIndex === -1) {
      return res.status(404).json({ success: false, error: 'Post not found' });
    }
    
    const postToDelete = data.posts[postIndex];
    const threadId = postToDelete.threadId;

    // Filter out the post from the posts array
    data.posts = data.posts.filter(p => p.id !== id);

    // Find the parent thread and decrement its replyCount
    const parentThread = data.threads.find(t => t.id === threadId);
    if (parentThread) {
      parentThread.replyCount = Math.max(0, parentThread.replyCount - 1);
    }

    // Write the updated data back to the file
    await writeData(data);

    // Respond with success
    res.status(200).json({ success: true, message: 'Post deleted successfully' });

  } catch (error) {
    console.error('Error processing DELETE request for post:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
}
