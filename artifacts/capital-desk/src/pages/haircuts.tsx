import { useGetHaircutSchedule } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatPercent } from "@/lib/format";

export default function Haircuts() {
  const { data: schedule, isLoading } = useGetHaircutSchedule();

  if (isLoading) {
    return <div className="flex h-full min-h-[400px] items-center justify-center text-muted-foreground">Loading schedule...</div>;
  }

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Haircut Schedule</h1>
        <p className="text-muted-foreground mt-1">Reference table for 15c3-1 regulatory deductions by security type</p>
      </header>

      <Card className="shadow-sm">
        <CardHeader className="py-5 border-b bg-muted/20">
          <CardTitle className="text-xl">Statutory Haircuts</CardTitle>
          <CardDescription>Standard deductions applied to proprietary positions per SEC Rule 15c3-1(c)(2)(vi)</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table className="table-layout-fixed w-full">
              <TableHeader>
                <TableRow className="bg-muted/10 hover:bg-muted/10">
                  <TableHead className="w-[200px]">Security Type</TableHead>
                  <TableHead className="w-[100px] text-right">Rate</TableHead>
                  <TableHead className="w-[150px]">Rule Ref</TableHead>
                  <TableHead>Description</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {schedule?.map((item) => (
                  <TableRow key={item.securityType}>
                    <TableCell className="font-semibold text-foreground">{item.label}</TableCell>
                    <TableCell className="text-right font-mono text-num font-medium text-destructive">{formatPercent(item.haircutRate)}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{item.ruleReference}</TableCell>
                    <TableCell className="text-sm text-muted-foreground leading-relaxed py-3">{item.description}</TableCell>
                  </TableRow>
                ))}
                {(!schedule || schedule.length === 0) && (
                  <TableRow>
                    <TableCell colSpan={4} className="h-32 text-center text-muted-foreground">
                      No schedule data available
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
