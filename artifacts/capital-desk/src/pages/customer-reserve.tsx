import { useState } from "react";
import { 
  useComputeCustomerReserve,
  useListReserveItems,
  useCreateReserveItem,
  useUpdateReserveItem,
  useDeleteReserveItem,
  getListReserveItemsQueryKey,
  ReserveCategory,
  ReserveItem
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Plus, MoreHorizontal, Pencil, Trash2, PiggyBank } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";

const itemSchema = z.object({
  category: z.nativeEnum(ReserveCategory),
  description: z.string().min(1, "Description is required"),
  amount: z.coerce.number().min(0, "Amount must be positive"),
});

export default function CustomerReserve() {
  const { data: reserveData, isLoading: resLoading } = useComputeCustomerReserve();
  const { data: items = [], isLoading: itemsLoading } = useListReserveItems();
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const createMutation = useCreateReserveItem();
  const updateMutation = useUpdateReserveItem();
  const deleteMutation = useDeleteReserveItem();

  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ReserveItem | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const form = useForm<z.infer<typeof itemSchema>>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      category: ReserveCategory.CREDIT,
      description: "",
      amount: 0,
    },
  });

  const isLoading = resLoading || itemsLoading;

  if (isLoading || !reserveData) {
    return <div className="flex h-full items-center justify-center text-muted-foreground">Computing reserve...</div>;
  }

  const openCreateDialog = (category?: ReserveCategory) => {
    setEditingItem(null);
    form.reset({
      category: category || ReserveCategory.CREDIT,
      description: "",
      amount: 0,
    });
    setItemDialogOpen(true);
  };

  const openEditDialog = (item: ReserveItem) => {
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
            queryClient.invalidateQueries({ queryKey: getListReserveItemsQueryKey() });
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
            queryClient.invalidateQueries({ queryKey: getListReserveItemsQueryKey() });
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
          queryClient.invalidateQueries({ queryKey: getListReserveItemsQueryKey() });
          toast({ title: "Item deleted" });
          setDeleteId(null);
        },
        onError: (error) => toast({ title: "Error", description: error.error, variant: "destructive" })
      }
    );
  };

  const renderItemTable = (category: ReserveCategory, title: string, total: number) => {
    const categoryItems = items.filter(i => i.category === category);
    
    return (
      <div className="flex-1 min-w-[300px]">
        <div className="flex justify-between items-center mb-2">
          <h3 className="text-lg font-semibold">{title}</h3>
          <Button variant="outline" size="sm" onClick={() => openCreateDialog(category)}>
            <Plus className="mr-2 h-3 w-3" /> Add
          </Button>
        </div>
        <div className="rounded-md border h-[400px] flex flex-col">
          <div className="flex-1 overflow-auto">
            <Table>
              <TableBody>
                {categoryItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground h-16">No items added</TableCell>
                  </TableRow>
                ) : (
                  categoryItems.map(item => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.description}</TableCell>
                      <TableCell className="text-right font-mono">{formatCurrency(item.amount)}</TableCell>
                      <TableCell className="w-[40px] px-1">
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
              </TableBody>
            </Table>
          </div>
          <div className="border-t bg-muted/50 p-4 font-bold flex justify-between">
            <span>Total {title}</span>
            <span className="font-mono">{formatCurrency(total)}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Customer Reserve</h1>
          <p className="text-muted-foreground">SEC Rule 15c3-3 Special Reserve Bank Account Computation</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="bg-muted/20">
          <CardHeader className="py-4">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Credits</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono">{formatCurrency(reserveData.totalCredits)}</div>
          </CardContent>
        </Card>
        <Card className="bg-muted/20">
          <CardHeader className="py-4">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Debits</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono">{formatCurrency(reserveData.totalDebits)}</div>
          </CardContent>
        </Card>
        <Card className="bg-primary text-primary-foreground border-primary">
          <CardHeader className="py-4">
            <CardTitle className="text-sm font-medium text-primary-foreground/80">Reserve Required</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono">{formatCurrency(reserveData.reserveRequired)}</div>
            <p className="text-xs text-primary-foreground/60 mt-1">Credits - Debits</p>
          </CardContent>
        </Card>
        <Card className={`${reserveData.surplusDeficiency < 0 ? 'border-destructive bg-destructive/10' : 'border-status-compliant bg-status-compliant/10'}`}>
          <CardHeader className="py-4">
            <CardTitle className={`text-sm font-medium ${reserveData.surplusDeficiency < 0 ? 'text-destructive' : 'text-status-compliant'}`}>
              Surplus / (Deficiency)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold font-mono ${reserveData.surplusDeficiency < 0 ? 'text-destructive' : 'text-status-compliant'}`}>
              {formatCurrency(reserveData.surplusDeficiency)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Reserve On Deposit: {formatCurrency(reserveData.reserveOnDeposit)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="border-b bg-muted/10">
          <div className="flex items-center gap-2">
            <PiggyBank className="h-5 w-5 text-muted-foreground" />
            <CardTitle>Reserve Formula</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="flex flex-col lg:flex-row gap-6">
            {renderItemTable(ReserveCategory.CREDIT, "Credit Items", reserveData.totalCredits)}
            {renderItemTable(ReserveCategory.DEBIT, "Debit Items", reserveData.totalDebits)}
          </div>
        </CardContent>
        <CardFooter className="bg-muted/30 border-t py-6 flex flex-col sm:flex-row gap-4 justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="text-sm text-muted-foreground text-right">
              <div>Excess of total credits over total debits</div>
              <div>required to be on deposit</div>
            </div>
            <div className="text-3xl font-bold font-mono underline decoration-double underline-offset-4">
              {formatCurrency(reserveData.reserveRequired)}
            </div>
          </div>
        </CardFooter>
      </Card>

      <Dialog open={itemDialogOpen} onOpenChange={setItemDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingItem ? "Edit Reserve Item" : "Add Reserve Item"}</DialogTitle>
            <DialogDescription>
              Enter the item details for the 15c3-3 computation.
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
                        {Object.values(ReserveCategory).map((cat) => (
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
                      <Input placeholder="Customer Free Credit Balances" {...field} />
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
    </div>
  );
}
