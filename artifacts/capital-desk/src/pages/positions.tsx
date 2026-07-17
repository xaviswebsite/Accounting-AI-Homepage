import { useState } from "react";
import { useListPositions, useCreatePosition, useUpdatePosition, useDeletePosition, getListPositionsQueryKey } from "@workspace/api-client-react";
import { Position, PositionInput, SecurityType } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency, formatPercent } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Plus, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";

const positionSchema = z.object({
  symbol: z.string().min(1, "Symbol is required"),
  description: z.string().optional(),
  securityType: z.nativeEnum(SecurityType),
  quantity: z.coerce.number().min(0, "Quantity must be positive"),
  price: z.coerce.number().min(0, "Price must be positive"),
});

export default function Positions() {
  const { data: positions = [], isLoading } = useListPositions();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const createMutation = useCreatePosition();
  const updateMutation = useUpdatePosition();
  const deleteMutation = useDeletePosition();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPosition, setEditingPosition] = useState<Position | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const form = useForm<z.infer<typeof positionSchema>>({
    resolver: zodResolver(positionSchema),
    defaultValues: {
      symbol: "",
      description: "",
      securityType: SecurityType.EQUITY_LISTED,
      quantity: 0,
      price: 0,
    },
  });

  const openCreateDialog = () => {
    setEditingPosition(null);
    form.reset({
      symbol: "",
      description: "",
      securityType: SecurityType.EQUITY_LISTED,
      quantity: 0,
      price: 0,
    });
    setDialogOpen(true);
  };

  const openEditDialog = (position: Position) => {
    setEditingPosition(position);
    form.reset({
      symbol: position.symbol,
      description: position.description || "",
      securityType: position.securityType,
      quantity: position.quantity,
      price: position.price,
    });
    setDialogOpen(true);
  };

  const onSubmit = (values: z.infer<typeof positionSchema>) => {
    if (editingPosition) {
      updateMutation.mutate(
        { id: editingPosition.id, data: values },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListPositionsQueryKey() });
            toast({ title: "Position updated" });
            setDialogOpen(false);
          },
          onError: (error) => {
            toast({ title: "Error updating position", description: error.error || "Unknown error", variant: "destructive" });
          }
        }
      );
    } else {
      createMutation.mutate(
        { data: values },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListPositionsQueryKey() });
            toast({ title: "Position added" });
            setDialogOpen(false);
          },
          onError: (error) => {
            toast({ title: "Error creating position", description: error.error || "Unknown error", variant: "destructive" });
          }
        }
      );
    }
  };

  const confirmDelete = () => {
    if (!deleteId) return;
    deleteMutation.mutate(
      { id: deleteId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListPositionsQueryKey() });
          toast({ title: "Position deleted" });
          setDeleteId(null);
        },
        onError: (error) => {
          toast({ title: "Error deleting position", description: error.error || "Unknown error", variant: "destructive" });
          setDeleteId(null);
        }
      }
    );
  };

  const totalMarketValue = positions.reduce((sum, p) => sum + p.marketValue, 0);
  const totalHaircut = positions.reduce((sum, p) => sum + p.haircutAmount, 0);

  if (isLoading) {
    return <div className="flex h-full min-h-[400px] items-center justify-center text-muted-foreground">Loading positions...</div>;
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Security Positions</h1>
          <p className="text-muted-foreground mt-1">Manage proprietary inventory for haircut computation</p>
        </div>
        <Button onClick={openCreateDialog} className="shrink-0">
          <Plus className="mr-2 h-4 w-4" /> Add Position
        </Button>
      </header>

      <Card className="shadow-sm">
        <CardHeader className="py-5 border-b bg-muted/20">
          <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
            <CardTitle className="text-xl">Inventory Ledger</CardTitle>
            <div className="flex gap-8 text-sm">
              <div className="flex flex-col">
                <span className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Total MV</span>
                <span className="font-mono font-semibold text-lg">{formatCurrency(totalMarketValue)}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Total Haircuts</span>
                <span className="font-mono font-semibold text-lg text-destructive">{formatCurrency(totalHaircut)}</span>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/10 hover:bg-muted/10">
                  <TableHead className="w-[120px]">Symbol</TableHead>
                  <TableHead className="min-w-[150px]">Description</TableHead>
                  <TableHead className="w-[160px]">Type</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right">Market Value</TableHead>
                  <TableHead className="text-right">Haircut %</TableHead>
                  <TableHead className="text-right">Haircut Amt</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {positions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-40 text-center text-muted-foreground">
                      No positions found. Add a position to begin.
                    </TableCell>
                  </TableRow>
                ) : (
                  positions.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-semibold">{p.symbol}</TableCell>
                      <TableCell>
                        <div className="text-sm text-muted-foreground truncate max-w-[200px]" title={p.description || ""}>
                          {p.description || "—"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center rounded-md bg-secondary/60 px-2 py-1 text-xs font-medium text-secondary-foreground ring-1 ring-inset ring-secondary-border">
                          {p.securityType.replace(/_/g, ' ')}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-mono text-num">{p.quantity.toLocaleString()}</TableCell>
                      <TableCell className="text-right font-mono text-num">{formatCurrency(p.price)}</TableCell>
                      <TableCell className="text-right font-mono text-num">{formatCurrency(p.marketValue)}</TableCell>
                      <TableCell className="text-right font-mono text-num">{formatPercent(p.haircutRate)}</TableCell>
                      <TableCell className="text-right font-mono text-num text-destructive font-medium">{formatCurrency(p.haircutAmount)}</TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openEditDialog(p)}>
                              <Pencil className="mr-2 h-4 w-4" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeleteId(p.id)}>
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
          </div>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editingPosition ? "Edit Position" : "Add Position"}</DialogTitle>
            <DialogDescription>
              Enter the security details. Market value and haircuts are computed automatically.
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="symbol"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Symbol</FormLabel>
                      <FormControl>
                        <Input placeholder="AAPL" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="securityType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Security Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {Object.values(SecurityType).map((type) => (
                            <SelectItem key={type} value={type}>
                              {type.replace(/_/g, ' ')}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="Apple Inc. Common Stock" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="quantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Quantity</FormLabel>
                      <FormControl>
                        <Input type="number" step="any" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price</FormLabel>
                      <FormControl>
                        <Input type="number" step="any" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingPosition ? "Save Changes" : "Add Position"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Position</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this position? This action cannot be undone and will affect the net capital computation.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={deleteMutation.isPending}>
              Delete Position
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
