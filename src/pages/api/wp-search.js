export default function handler(req, res) {
  // Podstawowy endpoint dla kompatybilności
  const searchData = {
    posts: [],
    pages: [],
    products: [],
    timestamp: new Date().toISOString()
  };
  
  res.status(200).json(searchData);
}
