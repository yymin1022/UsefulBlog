import { TagInfo } from "@/utils/TagDataUtil";
import Link from "next/link";
import React from "react";

interface TagFilterProps {
    basePath: string;
    selectedTag: string | null;
    tags: TagInfo[];
    totalCount: number;
}

const TagFilter: React.FC<TagFilterProps> = ({
    basePath,
    selectedTag,
    tags,
    totalCount,
}) => {
    if (tags.length === 0) {
        return null;
    }

    return (
        <div className="w-full mb-[24px]">
            <div className="flex items-center gap-[8px] mb-[10px]">
                <span className="w-[3px] h-[16px] bg-primary-blog_blue rounded-full" />
                <span className="text-[12px] font-bold text-primary-blog_blue uppercase tracking-widest font-nanum-b">
                    Tags
                </span>
            </div>
            <div className="flex flex-row flex-wrap gap-[8px]">
                <TagFilterChip
                    count={totalCount}
                    href={basePath}
                    isActive={selectedTag === null}
                    label="All Posts"
                />
                {tags.map((tag) => {
                    const isActive = selectedTag === tag.name;
                    const href = isActive
                        ? basePath
                        : `${basePath}?tag=${encodeURIComponent(tag.name)}`;

                    return (
                        <TagFilterChip
                            key={tag.name}
                            count={tag.count}
                            href={href}
                            isActive={isActive}
                            label={`#${tag.name}`}
                        />
                    );
                })}
            </div>
        </div>
    );
};

interface TagFilterChipProps {
    count: number;
    href: string;
    isActive: boolean;
    label: string;
}

const TagFilterChip: React.FC<TagFilterChipProps> = ({
    count,
    href,
    isActive,
    label,
}) => {
    return (
        <Link
            href={href}
            scroll={false}
            aria-current={isActive ? "page" : undefined}
            className={`inline-flex items-center gap-[6px] px-[12px] py-[6px] rounded-full text-[12px] sm:text-[13px] transition-all duration-200 cursor-pointer border font-nanum-r ${
                isActive
                    ? "bg-primary-blog_blue text-primary-blog_white border-primary-blog_blue shadow-[0_4px_12px_rgba(22,78,171,0.18)]"
                    : "bg-[#EEF2FF]/70 text-primary-blog_blue border-transparent hover:bg-[#EEF2FF] hover:border-primary-blog_blue/20"
            }`}
        >
            <span className={isActive ? "font-nanum-b" : ""}>{label}</span>
            <span
                className={`text-[11px] px-[6px] py-[1px] rounded-full ${
                    isActive
                        ? "bg-white/20 text-primary-blog_white"
                        : "bg-white text-primary-blog_blue/80"
                }`}
            >
                {count}
            </span>
        </Link>
    );
};

export default TagFilter;
