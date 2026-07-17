import { useState } from "react";
import { 
  useListComputations,
  useDeleteComputation,
  getListComputationsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency, formatNumber, formatDateTime } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Trash2, Download, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Reports() {
  const { data: computations = [], isLoading } = useListComputations();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const deleteMutation = useDeleteComputation();
  const [deleteId, setDeleteId] = useState<number | null>(null);

  if (isLoading) {
    return <div className="flex h-full items-center justify-center text-muted-foreground">Loading reports...</div>;
  }

  const confirmDelete = () => {
    if (!deleteId) return;
    deleteMutation.mutate(
      { id: deleteId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListComputationsQueryKey() });
          toast({ title: "Report deleted" });
          setDeleteId(null);
        },
        onError: (error) => toast({ title: "Error", description: error.error, variant: "destructive" })
      }
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Saved Reports</h1>
          <p className="text-muted-foreground">Historical computation snapshots and compliance artifacts</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Computation Ledger</CardTitle>
          <CardDescription>All saved snapshots of 15c3-1 and 15c3-3 computations</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30 hover:bg-muted/30">
                <TableHead>Date / Time</TableHead>
                <TableHead>Label</TableHead>
                <TableHead className="text-right">Net Capital</TableHead>
                <TableHead className="text-right">Excess NC</TableHead>
                <TableHead className="text-right">AI Ratio</TableHead>
                <TableHead className="text-right">Reserve Req</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {computations.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <FileText className="h-8 w-8 text-muted-foreground/50" />
                      <p>No saved computations found.</p>
                      <p className="text-xs">Save a snapshot from the Net Capital page.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                computations.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono text-sm whitespace-nowrap">
                      {formatDateTime(c.computationDate)}
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold">{c.label}</div>
                      <div className="text-xs text-muted-foreground">{c.notes}</div>
                    </TableCell>
                    <TableCell className="text-right font-mono">{formatCurrency(c.netCapital)}</TableCell>
                    <TableCell className={`text-right font-mono ${c.excessNetCapital < 0 ? 'text-destructive' : 'text-status-compliant'}`}>
                      {formatCurrency(c.excessNetCapital)}
                    </TableCell>
                    <TableCell className={`text-right font-mono ${c.aggregateIndebtednessRatio >= 15 ? 'text-destructive' : ''}`}>
                      {formatNumber(c.aggregateIndebtednessRatio)}x
                    </TableCell>
                    <TableCell className="text-right font-mono">{formatCurrency(c.customerReserveRequired)}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => toast({ description: "Exporting not yet implemented in this demo." })}>
                            <Download className="mr-2 h-4 w-4" /> Export CSV
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeleteId(c.id)}>
                            <Trash2 className="mr-2 h-4 w-4" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Report</DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently delete this computation snapshot? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={deleteMutation.isPending}>
              Delete Report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
