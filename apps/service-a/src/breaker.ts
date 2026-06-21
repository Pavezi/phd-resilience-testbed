import CircuitBreaker from 'opossum';
import { publishMessage } from './rabbitmq';

const breakerOptions = {
    timeout: 3000, // Se demorar mais de 3s, conta como falha
    errorThresholdPercentage: 50, // Abre o circuito se 50% falhar
    resetTimeout: 10000 // Tenta novamente após 10 segundos
};

export const publishBreaker = new CircuitBreaker(publishMessage, breakerOptions);

publishBreaker.on('open', () => console.warn('CIRCUIT BREAKER OPENED! Falling back.'));
publishBreaker.on('halfOpen', () => console.log('CIRCUIT BREAKER HALF-OPEN. Testing next request.'));
publishBreaker.on('close', () => console.log('CIRCUIT BREAKER CLOSED. Normal operation resumed.'));
publishBreaker.fallback(() => {
    throw new Error('Service is degraded. Circuit breaker is open.');
});
