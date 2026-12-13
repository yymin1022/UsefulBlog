import { PostCategory } from "@/utils/CategoryUtil";
import { createPostImageResponse, getPostImage } from "@/utils/PostDataUtil";
import { getRedirectTarget } from "@/utils/ShortUrlUtil";
import { NextRequest, NextResponse } from "next/server";

const THUMBNAIL_FILENAME = "thumb.png";

/**
 * Serves a post's thumb.png from CDN, falling back to the project's GitHub avatar or /logo.png.
 */
export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const postID = searchParams.get("postID");
        const postType = searchParams.get("postType");

        if (!postID || !postType) {
            return new Response("Missing parameters", { status: 400 });
        }

        const result = await getPostImage(postType, postID, THUMBNAIL_FILENAME);
        if (result.RESULT_CODE !== 200) {
            if (postType === PostCategory.PROJECT) {
                const targetUrl = await getRedirectTarget(postID);
                if (targetUrl) {
                    const match = targetUrl.match(/github\.com\/([^/]+)/);
                    if (match && match[1]) {
                        return NextResponse.redirect(`https://github.com/${match[1]}.png`, 307);
                    }
                }
            }

            const { origin } = new URL(req.url);
            return NextResponse.redirect(`${origin}/logo.png`, 307);
        }

        return createPostImageResponse(result.RESULT_DATA.ImageData, THUMBNAIL_FILENAME);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Internal server error";
        return new Response(message, { status: 500 });
    }
}
