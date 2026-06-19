const express = require('express');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3002;

// In-memory driver store
const drivers = new Map();

// Seed some F1 drivers
const seed = [
  { id: uuidv4(), name: 'Max Verstappen', team: 'Red Bull Racing', points: 0 },
  { id: uuidv4(), name: 'Lewis Hamilton', team: 'Ferrari', points: 0 },
  { id: uuidv4(), name: 'Charles Leclerc', team: 'Ferrari', points: 0 },
  { id: uuidv4(), name: 'Lando Norris', team: 'McLaren', points: 0 },
];
seed.forEach(d => drivers.set(d.id, d));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'driver-service' });
});

app.get('/drivers', (req, res) => {
  res.json(Array.from(drivers.values()));
});

app.get('/drivers/:id', (req, res) => {
  const driver = drivers.get(req.params.id);
  if (!driver) return res.status(404).json({ error: 'Driver not found' });
  res.json(driver);
});

app.post('/drivers', (req, res) => {
  const { name, team, points = 0 } = req.body;
  if (!name || !team) {
    return res.status(400).json({ error: 'Name and team required' });
  }

  const driver = { id: uuidv4(), name, team, points };
  drivers.set(driver.id, driver);
  res.status(201).json(driver);
});

app.patch('/drivers/:id/points', (req, res) => {
  const driver = drivers.get(req.params.id);
  if (!driver) return res.status(404).json({ error: 'Driver not found' });

  const { points } = req.body;
  if (typeof points !== 'number') {
    return res.status(400).json({ error: 'Points must be a number' });
  }

  driver.points += points;
  drivers.set(driver.id, driver);
  res.json(driver);
});

app.delete('/drivers/:id', (req, res) => {
  if (!drivers.has(req.params.id)) {
    return res.status(404).json({ error: 'Driver not found' });
  }
  drivers.delete(req.params.id);
  res.status(204).send();
});

app.listen(PORT, () => {
  console.log(`driver-service running on port ${PORT}`);
});