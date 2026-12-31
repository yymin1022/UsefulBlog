import type { MetadataRoute } from "next";
import { isSitemapSupported, PostCategory } from "@/utils/CategoryUtil";
import { CDN_BASE_URL, SITE_URL } from "@/utils/PostDataUtil";

export const revalidate = 86400; // 24시간마다 백그라운드 갱신 (ISR)

interface PostIndexItem {
    postID: string;
    postDate?: string;
}

function parsePostDate(dateStr?: string): Date | undefined {
    if (!dateStr) return undefined;

    // solving 카테고리 문제 번호("BOJ 32932", "Programmers 12906") 및 임의 텍스트 필터링
    if (/^(boj|programmers)/i.test(dateStr.trim())) {
        return undefined;
    }

    const cleaned = dateStr.replace(/\./g, ",");
    const parsed = new Date(cleaned);
    const time = parsed.getTime();

    if (isNaN(time)) return undefined;

    // 정상적인 연도 범위 (2000년 ~ 2100년) 외의 날짜는 제외
    const year = parsed.getFullYear();
    if (year < 2000 || year > 2100) {
        return undefined;
    }

    return parsed;
}

function getLatestPostDate(posts: PostIndexItem[] = []): Date | undefined {
    const times = posts.flatMap((post) => parsePostDate(post.postDate)?.getTime() ?? []);
    return times.length > 0 ? new Date(Math.max(...times)) : undefined;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    // 1. UsefulBlog_Data의 posts.json에서 전체 포스트 목록 가져오기
    let postsIndex: Record<string, PostIndexItem[]> = {};
    try {
        const response = await fetch(`${CDN_BASE_URL}/posts.json`, {
            next: { revalidate: 86400 },
        });

        if (response.ok) {
            postsIndex = await response.json();
        }
    } catch (error) {
        console.error("Failed to generate dynamic sitemap:", error);
    }

    // 2. 고정 페이지 목록 (Home 및 카테고리 목록 페이지)
    const listCategories = [PostCategory.BLOG, PostCategory.PROJECT, PostCategory.SOLVING];
    const staticRoutes: MetadataRoute.Sitemap = [
        { url: SITE_URL },
        ...listCategories.map((category) => ({
            url: `${SITE_URL}/${category}`,
            lastModified: getLatestPostDate(postsIndex[category]),
        })),
    ];

    // 3. 개별 포스트 목록
    const postRoutes: MetadataRoute.Sitemap = Object.entries(postsIndex).flatMap(([category, posts]) => {
        if (!Array.isArray(posts) || !isSitemapSupported(category)) return [];

        return posts
            .filter((post) => Boolean(post.postID))
            .map((post) => ({
                url: `${SITE_URL}/${category}/${post.postID}`,
                lastModified: parsePostDate(post.postDate),
            }));
    });

    return [...staticRoutes, ...postRoutes];
}
