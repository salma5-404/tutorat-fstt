const router = require('express').Router();
const { inscrire } = require('../services/authService');

router.post('/register', async (req, res) => {
  res.status(201).json(await inscrire(req.body || {}));
});

module.exports = router;