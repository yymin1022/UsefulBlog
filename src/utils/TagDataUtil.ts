import { CDN_BASE_URL, fetchWithTimeout, isSafeInput } from "@/utils/PostDataUtil";
import { cache } from "react";

/** Single representative tag summary item in tags.json */
export interface TagInfo {
    count: number;
    name: string;
}

/** Precomputed tag list and postID mapping for a category */
export interface CategoryTagInfo {
    postsByTag: Record<string, string[]>;
    tags: TagInfo[];
}

/** Parsed tags.json index keyed by category slug */
export type TagsIndex = Record<string, CategoryTagInfo>;

const TAG_CACHE_TTL_MS = 60 * 1000;

let cachedTagsIndex: TagsIndex | null = null;
let cachedAt = 0;
let inFlightTagsFetch: Promise<TagsIndex> | null = null;

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseTagItems(rawTags: unknown): TagInfo[] {
    if (!Array.isArray(rawTags)) return [];

    const items: TagInfo[] = [];
    for (const entry of rawTags) {
        if (!isPlainObject(entry)) continue;
        if (typeof entry.name !== "string" || typeof entry.count !== "number") continue;
        items.push({ name: entry.name, count: entry.count });
    }
    return items;
}

function parsePostsByTag(rawMap: unknown): Record<string, string[]> {
    if (!isPlainObject(rawMap)) return {};

    const postsByTag: Record<string, string[]> = {};
    for (const [tagName, postIDs] of Object.entries(rawMap)) {
        if (!Array.isArray(postIDs)) continue;
        postsByTag[tagName] = postIDs.filter((id): id is string => typeof id === "string");
    }
    return postsByTag;
}

function parseCategoryTagInfo(raw: unknown): CategoryTagInfo {
    if (!isPlainObject(raw)) {
        return { tags: [], postsByTag: {} };
    }

    return {
        tags: parseTagItems(raw.tags),
        postsByTag: parsePostsByTag(raw.postsByTag),
    };
}

function parseTagsIndex(raw: unknown): TagsIndex {
    if (!isPlainObject(raw)) {
        throw new Error("Invalid tags index structure: expected a JSON object");
    }

    const index: TagsIndex = {};
    for (const [category, categoryData] of Object.entries(raw)) {
        index[category] = parseCategoryTagInfo(categoryData);
    }
    return index;
}

async function loadTagsIndex(): Promise<TagsIndex> {
    const now = Date.now();
    if (cachedTagsIndex && now - cachedAt < TAG_CACHE_TTL_MS) {
        return cachedTagsIndex;
    }

    if (inFlightTagsFetch) {
        return inFlightTagsFetch;
    }

    inFlightTagsFetch = (async () => {
        const url = `${CDN_BASE_URL}/tags.json`;
        const response = await fetchWithTimeout(url, {
            next: { revalidate: 60 },
        });
        if (!response.ok) {
            throw new Error(`Failed to fetch tags index (HTTP ${response.status})`);
        }

        const rawData = await response.json();
        const parsed = parseTagsIndex(rawData);
        cachedTagsIndex = parsed;
        cachedAt = Date.now();
        return parsed;
    })().finally(() => {
        inFlightTagsFetch = null;
    });

    return inFlightTagsFetch;
}

export const getTagsIndex = cache(async () => {
    return loadTagsIndex();
});

export const getCategoryTagInfo = cache(async (postType: string) => {
    const resultData = {
        RESULT_CODE: 0,
        RESULT_MSG: "",
        RESULT_DATA: {
            tags: [] as TagInfo[],
            postsByTag: {} as Record<string, string[]>,
        } as CategoryTagInfo,
    };

    if (!isSafeInput(postType)) {
        resultData.RESULT_CODE = 100;
        resultData.RESULT_MSG = "Invalid post type";
        return resultData;
    }

    try {
        const tagsIndex = await getTagsIndex();
        const categoryTags = tagsIndex[postType];

        if (categoryTags) {
            resultData.RESULT_DATA = categoryTags;
        }
        resultData.RESULT_CODE = 200;
        resultData.RESULT_MSG = "Success";
    } catch (error: any) {
        resultData.RESULT_CODE = 100;
        resultData.RESULT_MSG = error.message || String(error);
    }

    return resultData;
});
