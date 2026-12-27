interface TokenBucket {
    tokens: number,
    lastRefillTime: number
}

const BUCKET_CAPACITY = 5;

const tokenBuckets = new Map<string, TokenBucket>();

const getTockenBucket = (ip:string): TokenBucket => {

    const existingBucket = tokenBuckets.get(ip);

    if(existingBucket) return existingBucket;

    const newBucket: TokenBucket = {
        tokens: BUCKET_CAPACITY,
        lastRefillTime: Date.now()
    }

    tokenBuckets.set(ip, newBucket);

    return newBucket;

}

const REFILL_RATE = 1 // 1 token per second

const refillTokens = (bucket: TokenBucket): void => {
    const currentTime = Date.now();

    const elapsedTime = (currentTime - bucket.lastRefillTime) / 1000;

    const tokensToAdd = elapsedTime * REFILL_RATE;

    bucket.tokens = Math.min(
        BUCKET_CAPACITY,
        bucket.tokens + tokensToAdd
    )

    bucket.lastRefillTime = currentTime;

}

const consumeToken = (bucket: TokenBucket): boolean => {

    if(bucket.tokens < 1) return false;

    bucket.tokens -= 1;

    return true;

}

export const isRequestAllowed = (ip: string): boolean => {

    const bucket = getTockenBucket(ip);

    refillTokens(bucket);

    return consumeToken(bucket);

}


const BUCKET_INACTIVITY_LIMIT = 10 * 60 * 1000; // 10 minutes

export const cleanupStaleBuckets = (): void => {
    const currentTime = Date.now();

    for(const [ip, bucket] of tokenBuckets){
        const inactiveTime = currentTime - bucket.lastRefillTime;

        if(inactiveTime > BUCKET_INACTIVITY_LIMIT){
            tokenBuckets.delete(ip);
        }
    }
}

setInterval(cleanupStaleBuckets, 60 * 1000).unref();