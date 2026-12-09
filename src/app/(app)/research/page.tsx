import { ComingSoon } from "@/components/ComingSoon";
export const metadata = { title: "Research" };
export default function Page() {
  return <ComingSoon title="Product & market research" phase="phase 3" points={[
    "A page for any Pokémon product with images, set, release date and price history.",
    "Recent sold prices and number of sales from licensed price sources, each labeled with its source and date.",
    "Watchlist and side-by-side comparison of products you're thinking of buying.",
    "Trending and falling products, split into sealed, singles and graded.",
  ]} note="Until then, use the Profit calculator and record market values (with where and when you checked) on inventory items." />;
}
