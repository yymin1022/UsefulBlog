import PostCard from "@/app/[type]/_component/PostCard/PostCard";
import TagFilter from "@/app/[type]/_component/TagFilter/TagFilter";
import AdSense from "@/app/_component/AdSense/AdSense";
import { ADSENSE_SLOTS } from "@/utils/adsense";
import { getCategoryNameEn, isAdSupported, isRobotSupported, isTagFilterSupported, isValidCategory, PostCategory } from "@/utils/CategoryUtil";
import { getPostList, PostData } from "@/utils/PostDataUtil";
import { CategoryTagInfo, getCategoryTagInfo } from "@/utils/TagDataUtil";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import React, { Suspense } from "react";
import PostListLoading from "./loading";


export async function generateMetadata({
    params,
}: {
    params: Promise<{ type: string }>;
}): Promise<Metadata> {
    const { type } = await params;
    const categoryName = getCategoryNameEn(type);
    return {
        title: categoryName,
        description: `Useful의 IT블로그: ${categoryName} 포스팅 목록`,
        alternates: {
            canonical: type === PostCategory.ABOUT ? `/${PostCategory.ABOUT}/Useful` : `/${type}`,
        },
        robots: {
            index: isRobotSupported(type),
            follow: isRobotSupported(type),
        },
    };
}

export default async function PostListPage({
    params,
    searchParams,
}: {
    params: Promise<{ type: string }>;
    searchParams: Promise<{ tag?: string | string[] }>;
}) {
    const { type } = await params;
    if (!isValidCategory(type)) {
        notFound();
    }

    if (type === PostCategory.ABOUT) {
        redirect(`/${PostCategory.ABOUT}/Useful`);
    }

    return (
        <Suspense fallback={<PostListLoading />}>
            <PostListContent searchParams={searchParams} type={type} />
        </Suspense>
    );
}

async function PostListContent({
    searchParams,
    type,
}: {
    searchParams: Promise<{ tag?: string | string[] }>;
    type: string;
}) {
    const tagFilterSupported = isTagFilterSupported(type);
    const [listResult, tagResult, resolvedSearchParams] = await Promise.all([
        getPostList(type),
        tagFilterSupported ? getCategoryTagInfo(type) : Promise.resolve(null),
        searchParams,
    ]);

    const postList: PostData[] = listResult.RESULT_CODE === 200 ? listResult.RESULT_DATA.PostList : [];
    const tagInfo: CategoryTagInfo | null =
        tagResult && tagResult.RESULT_CODE === 200 ? tagResult.RESULT_DATA : null;

    const rawTag = Array.isArray(resolvedSearchParams.tag)
        ? resolvedSearchParams.tag[0]
        : resolvedSearchParams.tag;
    const selectedTag = tagInfo && rawTag ? rawTag.trim() : null;

    const filteredPosts = selectedTag && tagInfo
        ? (() => {
              const tagPostIDs = Object.hasOwn(tagInfo.postsByTag, selectedTag)
                  ? tagInfo.postsByTag[selectedTag]
                  : [];
              const matchedIDs = new Set(tagPostIDs);
              return postList.filter((post) => matchedIDs.has(post.postID));
          })()
        : postList;

    const pinnedPosts = filteredPosts.filter((post) => post.postIsPinned);
    const unpinnedPosts = filteredPosts.filter((post) => !post.postIsPinned);

    return (
        <div className="w-full max-w-[1000px] flex flex-col mx-auto px-[16px] sm:px-[24px] py-[30px] lg:my-[50px] animate-fade-in-up select-none">

            {/* ── Primary Tag Filter Bar ───────────────────────── */}
            {tagInfo && tagInfo.tags.length > 0 && (
                <TagFilter
                    basePath={`/${type}`}
                    selectedTag={selectedTag}
                    tags={tagInfo.tags}
                    totalCount={postList.length}
                />
            )}

            {/* ── Pinned / Featured Posts Section ─────────────── */}
            {pinnedPosts.length > 0 && (
                <div className="w-full mb-[10px]">
                    <div className="flex items-center gap-[8px] mb-[6px]">
                        <span className="w-[3px] h-[16px] bg-primary-blog_blue rounded-full" />
                        <span className="text-[12px] font-bold text-primary-blog_blue uppercase tracking-widest font-nanum-b">Featured</span>
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-[20px] w-full">
                        {pinnedPosts.map((post) => (
                            <PostCard key={post.postID} post={post} postType={type} />
                        ))}
                    </div>
                </div>
            )}

            {/* Divider */}
            {pinnedPosts.length > 0 && unpinnedPosts.length > 0 && (
                <hr className="w-full border-0 bg-gradient-to-r from-transparent via-[#DDDDDD] to-transparent h-[1px] my-[16px]" />
            )}

            {/* AdSense Ad Banner */}
            {isAdSupported(type) && (
                <AdSense adSlot={ADSENSE_SLOTS.POST_LIST} className="my-[16px]" />
            )}

            {/* ── Regular Posts Grid ───────────────────────────── */}
            {unpinnedPosts.length > 0 && (
                <div className="w-full">
                    {pinnedPosts.length > 0 && (
                        <div className="flex items-center gap-[8px] mb-[12px]">
                            <span className="w-[3px] h-[16px] bg-[#DDDDDD] rounded-full" />
                            <span className="text-[12px] font-bold text-[#9CA3AF] uppercase tracking-widest font-nanum-b">Posts</span>
                        </div>
                    )}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-[20px] w-full">
                        {unpinnedPosts.map((post) => (
                            <PostCard key={post.postID} post={post} postType={type} />
                        ))}
                    </div>
                </div>
            )}

            {/* ── Empty State ──────────────────────────────────── */}
            {filteredPosts.length === 0 && (
                <div className="w-full py-[48px] flex flex-col items-center justify-center text-center border border-[#EEF2F6] rounded-[16px] bg-primary-blog_white">
                    <p className={`text-[15px] text-primary-blog_gray font-nanum-r ${selectedTag ? "mb-[12px]" : ""}`}>
                        {selectedTag ? "해당 태그에 속한 글이 없습니다." : "등록된 글이 없습니다."}
                    </p>
                    {selectedTag && (
                        <Link
                            href={`/${type}`}
                            scroll={false}
                            className="px-[14px] py-[6px] rounded-full bg-[#EEF2FF] text-primary-blog_blue text-[13px] font-medium hover:bg-primary-blog_blue hover:text-primary-blog_white transition-colors duration-200 font-nanum-r"
                        >
                            전체 보기
                        </Link>
                    )}
                </div>
            )}
        </div>
    );
}
