import { PostCategory } from "@/utils/CategoryUtil";
import { CDN_BASE_URL, fetchWithTimeout, getPostList, isSafeInput } from "@/utils/PostDataUtil";
import { readFile } from "fs/promises";
import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import path from "path";

export const runtime = "nodejs";

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;
const BRAND_BLUE = "#164EAB";
const OG_CACHE_CONTROL = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";

let fontCache: Promise<[Buffer, Buffer]> | null = null;

function loadFonts(): Promise<[Buffer, Buffer]> {
    if (!fontCache) {
        const fontsDir = path.join(process.cwd(), "src", "fonts");
        fontCache = Promise.all([
            readFile(path.join(fontsDir, "NanumSquareB.otf")),
            readFile(path.join(fontsDir, "NanumSquareR.otf")),
        ]).catch((error) => {
            fontCache = null;
            throw error;
        });
    }
    return fontCache;
}

function getTitleFontSize(title: string): number {
    const length = title.trim().length;
    if (length <= 16) return 68;
    if (length <= 28) return 56;
    if (length <= 44) return 48;
    if (length <= 64) return 40;
    return 34;
}

async function fetchCustomPreview(postType: string, folderName: string): Promise<Response | null> {
    if (!isSafeInput(postType) || !isSafeInput(folderName)) {
        return null;
    }

    try {
        const url = `${CDN_BASE_URL}/${postType}/${folderName}/preview.png`;
        const response = await fetchWithTimeout(url, { timeout: 3000 });
        if (!response.ok) {
            return null;
        }

        const buffer = await response.arrayBuffer();
        return new Response(buffer, {
            headers: {
                "Content-Type": response.headers.get("content-type") || "image/png",
                "Cache-Control": OG_CACHE_CONTROL,
            },
        });
    } catch {
        return null;
    }
}

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const type = searchParams.get("type");
        const id = searchParams.get("id");

        let title = "Useful Blog";
        let tags: string[] = [];

        if (isSafeInput(type) && isSafeInput(id)) {
            const listResult = await getPostList(type!);
            if (listResult.RESULT_CODE === 200) {
                const post = listResult.RESULT_DATA.PostList.find((p) => p.postID === id);
                const folderName = post
                    ? (type === PostCategory.ABOUT ? id! : post.postURL)
                    : id!;

                const previewResponse = await fetchCustomPreview(type!, folderName);
                if (previewResponse) {
                    return previewResponse;
                }

                if (post) {
                    title = post.postTitle || "Useful Blog";
                    tags = Array.isArray(post.postTag) ? post.postTag.filter(Boolean) : [];
                }
            }
        }

        const [fontBold, fontRegular] = await loadFonts();
        const primaryTag = tags[0] ? `#${tags[0]}` : "";
        const secondaryTags = tags.slice(1, 3).map((tag) => `#${tag}`);
        const titleFontSize = getTitleFontSize(title);

        return new ImageResponse(
            (
                <div
                    style={{
                        width: "100%",
                        height: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: "#FFFFFF",
                        position: "relative",
                        padding: "0 128px",
                        fontFamily: "NanumSquareR",
                    }}
                >
                    {/* Top-left corner bracket */}
                    <div
                        style={{
                            position: "absolute",
                            top: 40,
                            left: 40,
                            width: 112,
                            height: 112,
                            borderTop: `14px solid ${BRAND_BLUE}`,
                            borderLeft: `14px solid ${BRAND_BLUE}`,
                            display: "flex",
                        }}
                    />

                    {/* Bottom-right corner bracket */}
                    <div
                        style={{
                            position: "absolute",
                            bottom: 40,
                            right: 40,
                            width: 112,
                            height: 112,
                            borderBottom: `14px solid ${BRAND_BLUE}`,
                            borderRight: `14px solid ${BRAND_BLUE}`,
                            display: "flex",
                        }}
                    />

                    {/* Subtle USEFUL watermark */}
                    <div
                        style={{
                            position: "absolute",
                            bottom: 46,
                            right: 76,
                            display: "flex",
                            fontSize: 164,
                            fontFamily: "NanumSquareB",
                            fontWeight: 700,
                            color: "#E5E7EB",
                            letterSpacing: "-0.03em",
                            lineHeight: 1,
                        }}
                    >
                        USEFUL
                    </div>

                    {/* Top tags row */}
                    <div
                        style={{
                            position: "absolute",
                            top: 68,
                            left: 84,
                            right: 84,
                            display: "flex",
                            flexDirection: "row",
                            justifyContent: "space-between",
                            alignItems: "flex-start",
                            fontSize: 30,
                            color: "#C4C9D4",
                        }}
                    >
                        <div style={{ display: "flex" }}>{primaryTag}</div>
                        <div
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "flex-end",
                                lineHeight: 1.3,
                            }}
                        >
                            {secondaryTags.map((tag) => (
                                <div key={tag} style={{ display: "flex" }}>
                                    {tag}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Centered post title */}
                    <div
                        style={{
                            display: "flex",
                            textAlign: "center",
                            justifyContent: "center",
                            color: BRAND_BLUE,
                            fontFamily: "NanumSquareB",
                            fontWeight: 700,
                            fontSize: titleFontSize,
                            lineHeight: 1.35,
                            wordBreak: "keep-all",
                        }}
                    >
                        {title}
                    </div>
                </div>
            ),
            {
                width: OG_WIDTH,
                height: OG_HEIGHT,
                fonts: [
                    {
                        name: "NanumSquareB",
                        data: fontBold,
                        style: "normal",
                        weight: 700,
                    },
                    {
                        name: "NanumSquareR",
                        data: fontRegular,
                        style: "normal",
                        weight: 400,
                    },
                ],
                headers: {
                    "Cache-Control": OG_CACHE_CONTROL,
                },
            }
        );
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Failed to generate OG image";
        return new Response(message, { status: 500 });
    }
}
