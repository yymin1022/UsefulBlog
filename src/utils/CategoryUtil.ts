export enum PostCategory {
    ABOUT = "about",
    BLOG = "blog",
    POLICY = "policy",
    PROJECT = "project",
    SOLVING = "solving",
}

export const CATEGORY_MAP: Record<PostCategory, { en: string; ko: string }> = {
    [PostCategory.BLOG]: { en: "Blog", ko: "블로그" },
    [PostCategory.PROJECT]: { en: "Project", ko: "프로젝트" },
    [PostCategory.SOLVING]: { en: "Problem Solving", ko: "Problem Solving" },
    [PostCategory.ABOUT]: { en: "About Me", ko: "소개" },
    [PostCategory.POLICY]: { en: "Policy", ko: "약관 및 정책" },
};

export function getCategoryNameEn(slug: string): string {
    return CATEGORY_MAP[slug as PostCategory]?.en || slug.charAt(0).toUpperCase() + slug.slice(1);
}

export function getCategoryNameKo(slug: string): string {
    return CATEGORY_MAP[slug as PostCategory]?.ko || slug;
}

export function isAdSupported(slug: string): boolean {
    return slug !== PostCategory.POLICY;
}

export function isCommentSupported(slug: string): boolean {
    return slug !== PostCategory.POLICY;
}

export function isLinkCardSupported(slug: string): boolean {
    return slug !== PostCategory.ABOUT;
}

export function isRobotSupported(slug: string): boolean {
    return isValidCategory(slug) && slug !== PostCategory.POLICY;
}

export function isSitemapSupported(slug: string): boolean {
    return slug !== PostCategory.PROJECT && slug !== PostCategory.POLICY;
}

export function isTagFilterSupported(slug: string): boolean {
    return (
        slug === PostCategory.BLOG ||
        slug === PostCategory.PROJECT ||
        slug === PostCategory.SOLVING
    );
}

export function isThumbnailSupported(slug: string): boolean {
    return slug === PostCategory.PROJECT;
}

export function isValidCategory(slug: string): slug is PostCategory {
    return Object.values(PostCategory).includes(slug as PostCategory);
}
