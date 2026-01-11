import { isAdmin } from '../../../lib/admin-auth';

export default function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      error: 'Method not allowed'
    });
  }

  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        success: false,
        error: 'Password is required'
      });
    }

    const authenticated = isAdmin(password);

    if (authenticated) {
      return res.status(200).json({
        success: true,
        message: 'Admin login successful'
      });
    } else {
      return res.status(401).json({
        success: false,
        error: 'Invalid admin password'
      });
    }
  } catch (error) {
    console.error('Admin login error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
}
