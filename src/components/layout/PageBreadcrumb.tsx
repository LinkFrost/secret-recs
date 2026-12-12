import Link from "next/link";
import { Fragment } from "react";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "~/components/ui/breadcrumb";

type PageBreadcrumbProps = {
  items: { label: string; href?: string }[];
};

export const PageBreadcrumb = ({ items }: PageBreadcrumbProps) => (
  <Breadcrumb>
    <BreadcrumbList>
      {items.map((item, index) => (
        <Fragment key={item.label}>
          {index > 0 && <BreadcrumbSeparator />}

          <BreadcrumbItem>
            {item.href ? (
              <BreadcrumbLink asChild>
                <Link href={item.href}>{item.label}</Link>
              </BreadcrumbLink>
            ) : (
              <BreadcrumbPage>{item.label}</BreadcrumbPage>
            )}
          </BreadcrumbItem>
        </Fragment>
      ))}
    </BreadcrumbList>
  </Breadcrumb>
);
