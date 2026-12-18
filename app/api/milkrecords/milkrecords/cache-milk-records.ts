import {cacheLife, cacheTag} from "next/cache"
import prisma from "@/lib/prisma";
export function tagMilkRecordsCache(userId :string) {
    return "milk-records-" + userId;
}

export function tagAllMilkRecordsCache() {
    return "milk-records-all";
}

export default async function getCachedMilkRecords(
    userId: string,
    pagenumber: number,
    username: string|undefined,
    isAdmin: boolean,
    fromDate:Date|undefined,
    toDate :Date|undefined,
) {
    "use cache";
    if (!fromDate) {
        fromDate = new Date(2026, 0, 1); // Default to January 1, 2024
    }
    if (!toDate) {
        toDate = new Date(); // Default to current date
    }
    const tag = tagMilkRecordsCache(userId);
    cacheLife("hours"); // Cache for 24 hours
    cacheTag(tag); // Tag the cache for invalidation
    if (isAdmin) {
        cacheTag(tagAllMilkRecordsCache());
    }
    const records = await prisma.milkRecord.findMany({
        where: {
            userId: {
                equals: isAdmin ? undefined : userId,
            },
            user: username ? {
                is: {
                    username: {
                        contains: username,
                    },
                },
            } : undefined,
            date: {
                gte: fromDate,
                lte: toDate,
            },
        },
        include: {
            user: {
                select: {
                    name: true,
                },
            },
        },
        orderBy: {
            date: "desc",
        },
        skip: (pagenumber - 1) * 10, // Skip records for previous pages
        take: 10, // Limit to 10 records per page
    });

    return {
        showUserName: isAdmin,
        records: records.map(({ user, ...record }) => ({
            ...record,
            ...(isAdmin ? { userName: user.name } : {}),
        })),
    };
}