import { readFile } from "fs/promises";
import { ImageResponse } from "next/og";
import path from "path";

export const runtime = "nodejs";

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;
const BRAND_BLUE = "#164EAB";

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

export async function GET() {
    try {
        const [fontBold, fontRegular] = await loadFonts();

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
                        color: BRAND_BLUE,
                        fontFamily: "NanumSquareB",
                        fontWeight: 700,
                        fontSize: 64,
                    }}
                >
                    Useful Blog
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
                    "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
                },
            }
        );
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Failed to generate OG image";
        return new Response(message, { status: 500 });
    }
}
