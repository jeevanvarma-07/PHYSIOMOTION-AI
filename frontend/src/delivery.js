// Only use for reads or a report carrying a stable, server-checked session token.
export async function retryDelivery(send, wait = ms => new Promise(resolve => setTimeout(resolve, ms))) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await send();
    } catch (error) {
      const transient = error instanceof TypeError || error.name === "TimeoutError" ||
        [502, 503, 504].includes(error.status);
      if (!transient || attempt >= 2) throw error;
      await wait(attempt === 0 ? 800 : 2400);
    }
  }
}
