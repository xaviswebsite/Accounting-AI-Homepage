import { useState } from "react";
import { 
  useComputeNetCapital, 
  useComputeCustomerReserve,
  useListCapitalItems,
  useCreateCapitalItem,
  useUpdateCapitalItem,
  useDeleteCapitalItem,
  useSaveComputation,
  getListCapitalItemsQueryKey,
  getListComputationsQueryKey,
  CapitalCategory,
  CapitalItem
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency, formatNumber } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Plus, MoreHorizontal, Pencil, Trash2, Save, Calculator } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";

const itemSchema = z.object({
  category: z.nativeEnum(CapitalCategory),
  description: z.string().min(1, "Description is required"),
  amount: z.coerce.number().min(0, "Amount must be positive"),
});

const saveSchema = z.object({
  label: z.string().min(1, "Label is required"),
  notes: z.string().optional(),
});

export default function NetCapital() {
  const { data: netCapitalData, isLoading: ncLoading } = useComputeNetCapital();
  const { data: reserveData, isLoading: resLoading } = useComputeCustomerReserve();
  const { data: items = [], isLoading: itemsLoading } = useListCapitalItems();
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const createMutation = useCreateCapitalItem();
  const updateMutation = useUpdateCapitalItem();
  const deleteMutation = useDeleteCapitalItem();
  const saveMutation = useSaveComputation();

  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CapitalItem | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const form = useForm<z.infer<typeof itemSchema>>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      category: CapitalCategory.ALLOWABLE_ASSET,
      description: "",
      amount: 0,
    },
  });

  const saveForm = useForm<z.infer<typeof saveSchema>>({
    resolver: zodResolver(saveSchema),
    defaultValues: {
      label: `Computation ${new Date().toISOString().split('T')[0]}`,
      notes: "",
    },
  });

  const isLoading = ncLoading || itemsLoading || resLoading;

  if (isLoading || !netCapitalData || !reserveData) {
    return <div className="flex h-full min-h-[400px] items-center justify-center text-muted-foreground">Computing net capital...</div>;
  }

  const openCreateDialog = (category?: CapitalCategory) => {
    setEditingItem(null);
    form.reset({
      category: category || CapitalCategory.ALLOWABLE_ASSET,
      description: "",
      amount: 0,
    });
    setItemDialogOpen(true);
  };

  const openEditDialog = (item: CapitalItem) => {
    setEditingItem(item);
    form.reset({
      category: item.category,
      description: item.description,
      amount: item.amount,
    });
    setItemDialogOpen(true);
  };

  const onSubmitItem = (values: z.infer<typeof itemSchema>) => {
    if (editingItem) {
      updateMutation.mutate(
        { id: editingItem.id, data: values },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListCapitalItemsQueryKey() });
            toast({ title: "Item updated" });
            setItemDialogOpen(false);
          },
          onError: (error) => toast({ title: "Error", description: error.error, variant: "destructive" })
        }
      );
    } else {
      createMutation.mutate(
        { data: values },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListCapitalItemsQueryKey() });
            toast({ title: "Item added" });
            setItemDialogOpen(false);
          },
          onError: (error) => toast({ title: "Error", description: error.error, variant: "destructive" })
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
          queryClient.invalidateQueries({ queryKey: getListCapitalItemsQueryKey() });
          toast({ title: "Item deleted" });
          setDeleteId(null);
        },
        onError: (error) => toast({ title: "Error", description: error.error, variant: "destructive" })
      }
    );
  };

  const onSaveSnapshot = (values: z.infer<typeof saveSchema>) => {
    saveMutation.mutate({
      data: {
        label: values.label,
        notes: values.notes,
        computationDate: new Date().toISOString(),
        netCapital: netCapitalData.netCapital,
        minimumNetCapital: netCapitalData.minimumNetCapital,
        excessNetCapital: netCapitalData.excessNetCapital,
        totalHaircuts: netCapitalData.totalHaircuts,
        aggregateIndebtedness: netCapitalData.aggregateIndebtedness,
        aggregateIndebtednessRatio: netCapitalData.aggregateIndebtednessRatio,
        customerReserveRequired: reserveData.reserveRequired,
        customerReserveOnDeposit: reserveData.reserveOnDeposit
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListComputationsQueryKey() });
        toast({ title: "Computation saved to reports" });
        setSaveDialogOpen(false);
      },
      onError: (error) => toast({ title: "Error saving computation", description: error.error, variant: "destructive" })
    });
  };

  const renderItemTable = (category: CapitalCategory, title: string, total: number, subtract: boolean = false) => {
    const categoryItems = items.filter(i => i.category === category);
    
    return (
      <div className="mb-8">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-lg font-semibold text-foreground">{title}</h3>
          <Button variant="outline" size="sm" onClick={() => openCreateDialog(category)}>
            <Plus className="mr-2 h-3 w-3" /> Add Item
          </Button>
        </div>
        <div className="rounded-md border bg-card overflow-hidden">
          <Table>
            <TableBody>
              {categoryItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground h-16">No items added</TableCell>
                </TableRow>
              ) : (
                categoryItems.map(item => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      <div className="truncate max-w-[300px]" title={item.description}>{item.description}</div>
                    </TableCell>
                    <TableCell className="text-right font-mono w-[200px]">{formatCurrency(item.amount)}</TableCell>
                    <TableCell className="w-[50px]">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEditDialog(item)}>
                            <Pencil className="mr-2 h-4 w-4" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeleteId(item.id)}>
                            <Trash2 className="mr-2 h-4 w-4" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
              <TableRow className="bg-muted/30 hover:bg-muted/30 font-semibold">
                <TableCell>Total {title}</TableCell>
                <TableCell className={`text-right font-mono ${subtract && total > 0 ? "text-destructive" : ""}`}>
                  {subtract && total > 0 ? `(${formatCurrency(total)})` : formatCurrency(total)}
                </TableCell>
                <TableCell></TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Net Capital Computation</h1>
          <p className="text-muted-foreground mt-1">SEC Rule 15c3-1 working sheet</p>
        </div>
        <Button onClick={() => setSaveDialogOpen(true)} className="bg-primary shrink-0">
          <Save className="mr-2 h-4 w-4" /> Save Snapshot
        </Button>
      </header>

      <div className="grid gap-6 md:grid-cols-4">
        <Card className="bg-muted/10 shadow-sm flex flex-col min-h-[120px]">
          <CardHeader className="py-4">
            <CardTitle className="text-sm font-medium text-muted-foreground">Net Capital</CardTitle>
          </CardHeader>
          <CardContent className="mt-auto">
            <div className="text-2xl font-bold font-mono truncate">{formatCurrency(netCapitalData.netCapital)}</div>
          </CardContent>
        </Card>
        <Card className="bg-muted/10 shadow-sm flex flex-col min-h-[120px]">
          <CardHeader className="py-4">
            <CardTitle className="text-sm font-medium text-muted-foreground">Minimum Requirement</CardTitle>
          </CardHeader>
          <CardContent className="mt-auto">
            <div className="text-2xl font-bold font-mono truncate">{formatCurrency(netCapitalData.minimumNetCapital)}</div>
          </CardContent>
        </Card>
        <Card className={`shadow-sm flex flex-col min-h-[120px] ${netCapitalData.excessNetCapital < 0 ? 'border-destructive bg-destructive/5' : 'border-status-compliant bg-status-compliant/5'}`}>
          <CardHeader className="py-4">
            <CardTitle className={`text-sm font-medium ${netCapitalData.excessNetCapital < 0 ? 'text-destructive' : 'text-status-compliant'}`}>
              Excess Net Capital
            </CardTitle>
          </CardHeader>
          <CardContent className="mt-auto">
            <div className={`text-2xl font-bold font-mono truncate ${netCapitalData.excessNetCapital < 0 ? 'text-destructive' : 'text-status-compliant'}`}>
              {formatCurrency(netCapitalData.excessNetCapital)}
            </div>
          </CardContent>
        </Card>
        <Card className={`shadow-sm flex flex-col min-h-[120px] ${netCapitalData.aggregateIndebtednessRatio >= 15 ? 'border-destructive bg-destructive/5' : 'bg-muted/10'}`}>
          <CardHeader className="py-4">
            <CardTitle className="text-sm font-medium text-muted-foreground">AI Ratio</CardTitle>
          </CardHeader>
          <CardContent className="mt-auto">
            <div className={`text-2xl font-bold font-mono truncate ${netCapitalData.aggregateIndebtednessRatio >= 15 ? 'text-destructive' : ''}`}>
              {formatNumber(netCapitalData.aggregateIndebtednessRatio)}x
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-sm">
        <CardHeader className="border-b bg-muted/20 py-5">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-muted-foreground" />
            <CardTitle className="text-xl">Computation Worksheet</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="pt-8">
          {renderItemTable(CapitalCategory.ALLOWABLE_ASSET, "Allowable Assets", netCapitalData.totalAllowableAssets)}
          {renderItemTable(CapitalCategory.LIABILITY, "Liabilities", netCapitalData.totalLiabilities, true)}
          {renderItemTable(CapitalCategory.DEDUCTION, "Non-Allowable Deductions", netCapitalData.totalDeductions, true)}
          {renderItemTable(CapitalCategory.SUBORDINATED_LOAN, "Subordinated Loans (Qualifying)", netCapitalData.totalSubordinatedLoans)}
          
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-3">Haircuts on Securities</h3>
            <div className="rounded-md border bg-card">
              <Table>
                <TableBody>
                  <TableRow className="bg-muted/30 hover:bg-muted/30 font-semibold">
                    <TableCell>Total Haircuts (Computed from Positions)</TableCell>
                    <TableCell className="text-right font-mono w-[200px] text-destructive">
                      {netCapitalData.totalHaircuts > 0 ? `(${formatCurrency(netCapitalData.totalHaircuts)})` : formatCurrency(0)}
                    </TableCell>
                    <TableCell className="w-[50px]"></TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
            <p className="text-sm text-muted-foreground mt-3">To manage haircuts, update inventory in the Positions tab.</p>
          </div>
        </CardContent>
        <CardFooter className="bg-muted/20 border-t py-6 flex flex-col sm:flex-row gap-4 justify-between sm:items-center">
          <div className="text-xl font-bold">Computed Net Capital</div>
          <div className="text-3xl font-bold font-mono underline decoration-double underline-offset-4 tracking-tight">
            {formatCurrency(netCapitalData.netCapital)}
          </div>
        </CardFooter>
      </Card>

      <Dialog open={itemDialogOpen} onOpenChange={setItemDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{editingItem ? "Edit Capital Item" : "Add Capital Item"}</DialogTitle>
            <DialogDescription>
              Enter the item details to include in the computation.
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmitItem)} className="space-y-4">
              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.values(CapitalCategory).map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat.replace(/_/g, ' ')}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Input placeholder="Cash in Bank" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount</FormLabel>
                    <FormControl>
                      <Input type="number" step="any" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => setItemDialogOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingItem ? "Save Changes" : "Add Item"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Item</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove this item from the computation?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={deleteMutation.isPending}>
              Delete Item
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Save Computation Snapshot</DialogTitle>
            <DialogDescription>
              Record the current Net Capital and Reserve computations to the reports ledger.
            </DialogDescription>
          </DialogHeader>
          <Form {...saveForm}>
            <form onSubmit={saveForm.handleSubmit(onSaveSnapshot)} className="space-y-4">
              <FormField
                control={saveForm.control}
                name="label"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Report Label</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={saveForm.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="End of day run..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="bg-muted p-4 rounded-md text-sm space-y-2 font-mono border">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Net Capital:</span>
                  <span className="font-semibold">{formatCurrency(netCapitalData.netCapital)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Excess NC:</span>
                  <span className={`font-semibold ${netCapitalData.excessNetCapital < 0 ? "text-destructive" : "text-status-compliant"}`}>
                    {formatCurrency(netCapitalData.excessNetCapital)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Reserve Surplus:</span>
                  <span className="font-semibold">{formatCurrency(reserveData.surplusDeficiency)}</span>
                </div>
              </div>
              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => setSaveDialogOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={saveMutation.isPending}>
                  Save Report
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
