import {
  AppShell,
  AppShellContent,
  AppShellHeader,
  Breadcrumb,
  BreadcrumbItem,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ComparisonTable,
  type ComparisonTableRow,
} from "@graftwork/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppSidebar } from "../../projects/[project]/app-sidebar";
import { formatDate } from "../../projects/data";
import { REVIEWS } from "../data";

type Props = { params: Promise<{ case: string }> };

async function findReview(params: Props["params"]) {
  const { case: id } = await params;
  return REVIEWS.find((review) => review.id === id) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const review = await findReview(params);
  return { title: `${review.customer} · Graftwork app` };
}

/** One review from the queue. Its three comparisons should line up with each other. */
export default async function ReviewPage({ params }: Props) {
  const review = await findReview(params);
  const hasMoved = review.address === "Changed";
  const matches = review.screening === "No matches" ? "None" : review.screening;
  const sections: { title: string; rows: ComparisonTableRow[] }[] = [
    {
      title: "Identity",
      rows: [
        { label: "Full name", before: review.customer, after: review.customer },
        { label: "Passport", before: "Valid", after: review.documents === "Complete" ? "Valid" : review.documents, changed: review.documents !== "Complete" },
      ],
    },
    {
      title: "Address",
      rows: [
        { label: "Home address", before: "12 Mill Lane, Leeds", after: hasMoved ? "4 Park Road, York" : "12 Mill Lane, Leeds", changed: hasMoved },
        { label: "Country", before: review.country, after: review.country },
      ],
    },
    {
      title: "Screening",
      rows: [{ label: "Possible matches", before: "None", after: matches, changed: matches !== "None" }],
    },
  ];

  return (
    <AppShell sidebar={<AppSidebar current="queue" />} skipLinkLabel={null}>
      <AppShellHeader>
        <Breadcrumb>
          <BreadcrumbItem href="/queue">Work queue</BreadcrumbItem>
          <BreadcrumbItem>{review.customer}</BreadcrumbItem>
        </Breadcrumb>
      </AppShellHeader>
      <AppShellContent id="main" className="mx-auto w-full max-w-4xl gap-6 py-6 md:px-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl leading-heading font-semibold">{review.customer}</h1>
          <p className="text-text-secondary">
            {review.type}, due {formatDate(review.due)}
          </p>
        </div>
        {sections.map(({ title, rows }) => (
          <Card key={title}>
            <CardHeader>
              <CardTitle>{title}</CardTitle>
            </CardHeader>
            <CardContent>
              <ComparisonTable
                aria-label={title}
                beforeHeading={`Last review, ${formatDate(review.lastReview)}`}
                afterHeading="Now"
                rows={rows}
              />
            </CardContent>
          </Card>
        ))}
      </AppShellContent>
    </AppShell>
  );
}
