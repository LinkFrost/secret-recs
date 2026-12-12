import Link from "next/link";

import { Tabs, TabsList, TabsTrigger } from "~/components/ui/tabs";

type LinkTabsProps = {
  value: string;
  items: { value: string; label: string; href: string }[];
};

// Tabs driven by the URL, so only the active tab's data is loaded.
export const LinkTabs = ({ value, items }: LinkTabsProps) => (
  <Tabs value={value}>
    <TabsList className="w-full justify-start overflow-x-auto sm:w-fit">
      {items.map((item) => (
        <TabsTrigger
          key={item.value}
          value={item.value}
          asChild
          className="px-4"
        >
          <Link href={item.href} scroll={false}>
            {item.label}
          </Link>
        </TabsTrigger>
      ))}
    </TabsList>
  </Tabs>
);
