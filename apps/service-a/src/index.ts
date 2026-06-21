import express from 'express';
import { connectRabbitMQ } from './rabbitmq';
import { publishBreaker } from './breaker';

const app = express();
app.use(express.json());

app.post('/produce', async (req, res) => {
    try {
        const payload = { ...req.body, timestamp: Date.now() };
        // Passa a payload para o Circuit Breaker, que chamará o publishMessage
        await publishBreaker.fire(payload);
        res.status(202).json({ message: 'Message queued successfully' });
    } catch (error: any) {
        if (error.message.includes('Circuit breaker is open')) {
            res.status(503).json({ error: 'Service Degraded: Fallback activated' });
        } else {
            res.status(500).json({ error: 'Internal Server Error' });
        }
    }
});

const PORT = process.env.PORT || 8080;

connectRabbitMQ().then(() => {
    app.listen(PORT, () => {
        console.log(`Service A (Producer) listening on port ${PORT}`);
    });
}).catch((err) => {
    console.error('Failed to start Service A:', err);
    process.exit(1);
});
