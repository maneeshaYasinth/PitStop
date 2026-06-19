const express = require('express');
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3003;
const DRIVER_SERVICE_URL = process.env.DRIVER_SERVICE_URL || 'http://localhost:3002';

const races = new Map();

const POINTS_TABLE = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'race-service' });
});

app.get('/races', (req, res) => {
  res.json(Array.from(races.values()));
});

app.get('/races/:id', (req, res) => {
  const race = races.get(req.params.id);
  if (!race) return res.status(404).json({ error: 'Race not found' });
  res.json(race);
});

app.post('/races', async (req, res) => {
  const { name, circuit, results } = req.body;

  if (!name || !circuit || !results || !Array.isArray(results) || results.length === 0) {
    return res.status(400).json({ error: 'name, circuit, and results array required' });
  }

  try {
    // Step 1: validate all driver IDs exist
    const validations = await Promise.all(
      results.map(driverId =>
        axios.get(`${DRIVER_SERVICE_URL}/drivers/${driverId}`)
          .then(r => ({ valid: true, driver: r.data }))
          .catch(() => ({ valid: false, driverId }))
      )
    );

    const invalid = validations.filter(v => !v.valid);
    if (invalid.length > 0) {
      return res.status(400).json({
        error: 'Some driver IDs are invalid',
        invalid: invalid.map(v => v.driverId)
      });
    }

    // Step 2: award points to each driver
    await Promise.all(
      results.map((driverId, index) => {
        const pts = POINTS_TABLE[index] || 0;
        if (pts === 0) return Promise.resolve();
        return axios.patch(`${DRIVER_SERVICE_URL}/drivers/${driverId}/points`, { points: pts });
      })
    );

    // Step 3: store the race result
    const race = {
      id: uuidv4(),
      name,
      circuit,
      date: new Date().toISOString(),
      results: results.map((driverId, index) => ({
        position: index + 1,
        driverId,
        driverName: validations[index].driver.name,
        points: POINTS_TABLE[index] || 0
      }))
    };

    races.set(race.id, race);
    res.status(201).json(race);

  } catch (err) {
    console.error('Error communicating with driver-service:', err.message);
    res.status(502).json({ error: 'Failed to communicate with driver-service' });
  }
});

app.listen(PORT, () => {
  console.log(`race-service running on port ${PORT}`);
});