import HomePageDesktop from "@/app/_component/HomePage/HomePageDesktop";
import type { Metadata } from "next";

export const metadata: Metadata = {
    alternates: {
        canonical: "/",
    },
};

export default function Home() {
    return (
        <div className="w-full">
            <HomePageDesktop/>
        </div>
    );
}
