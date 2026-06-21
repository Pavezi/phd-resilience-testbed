/**
 * Simulates failures and latency for Chaos Engineering.
 * Fails ~30% of the time, or adds 5s latency 10% of the time.
 */
export async function injectChaos() {
    const rand = Math.random();
    
    // 30% chance to fail completely
    if (rand < 0.30) {
        throw new Error('CHAOS: Simulated Internal Error in processing');
    }
    
    // 10% chance to add 5 seconds of latency
    if (rand >= 0.30 && rand < 0.40) {
        console.log('CHAOS: Injecting 5000ms latency');
        await new Promise(resolve => setTimeout(resolve, 5000));
    }
    
    // 60% chance to succeed normally
    return true;
}
