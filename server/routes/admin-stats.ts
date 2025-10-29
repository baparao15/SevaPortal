import express from 'express';
import { storage } from '../mysql-storage';

const router = express.Router();

// Get dashboard statistics
router.get('/dashboard-stats', async (req, res) => {
  try {
    const userId = (req as any).session?.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Check if user is government employee
    const user = await storage.getUser(userId);
    if (!user || user.userType !== 'government') {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get statistics
    const stats = await storage.getDashboardStats();
    
    res.json(stats);
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard statistics' });
  }
});

export default router;
