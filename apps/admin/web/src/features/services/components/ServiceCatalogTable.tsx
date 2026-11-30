/**
 * src/features/services/components/ServiceCatalogTable.tsx
 * ------------------------------------------------------------------
 * Service Catalog data table with create, edit, activate, deactivate actions.
 */

'use client';

import { useState, useCallback } from 'react';
import { Plus, Search, Filter, MoreHorizontal, Edit, CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Pagination } from '@/components/ui/pagination';
import { getCatalogStatusBadgeClass, getCatalogStatusLabel, type ServiceCatalogItem } from '../hooks/useServices';
import { useProfessions } from '@/features/professions/hooks/useProfessions';
import type { ServiceCatalogListParams, ServiceActionResult } from '../types';

interface ServiceCatalogTableProps {
  items: ServiceCatalogItem[];
  currentPage: number;
  total: number;
  onPageChange: (page: number) => void;
  onFilterChange: (filters: ServiceCatalogListParams) => void;
  initialFilters: { isActive?: 'true' | 'false' | 'all'; professionId?: string; q?: string; page?: number };
  isLoading: boolean;
  onRowClick?: (item: ServiceCatalogItem) => void;
  onCreate?: () => void;
  onEdit?: (item: ServiceCatalogItem) => void;
  onActivate?: (id: string) => Promise<ServiceActionResult>;
  onDeactivate?: (id: string) => Promise<ServiceActionResult>;
}

export function ServiceCatalogTable({
  items,
  currentPage,
  total,
  onPageChange,
  onFilterChange,
  initialFilters,
  isLoading,
  onRowClick,
  onCreate,
  onEdit,
  onActivate,
  onDeactivate,
}: ServiceCatalogTableProps) {
  const [searchQuery, setSearchQuery] = useState(initialFilters.q || '');
  const [statusFilter, setStatusFilter] = useState<'true' | 'false' | 'all'>(initialFilters.isActive || 'all');
  const [professionFilter, setProfessionFilter] = useState(initialFilters.professionId || 'all');

  const { professions } = useProfessions();

  const handleFilterChange = useCallback(() => {
    onFilterChange({
      isActive: statusFilter !== 'all' ? statusFilter : undefined,
      professionId: professionFilter && professionFilter !== 'all' ? professionFilter : undefined,
      q: searchQuery || undefined,
      page: 1,
    });
  }, [onFilterChange, statusFilter, professionFilter, searchQuery]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const handleStatusFilterChange = (value: string) => {
    setStatusFilter(value as 'true' | 'false' | 'all');
  };

  const handleProfessionFilterChange = (value: string) => {
    setProfessionFilter(value);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleFilterChange();
  };

  const totalPages = Math.ceil(total / 20);

  const handleActivate = (item: ServiceCatalogItem) => {
    if (onActivate) {
      onActivate(item.id).then((result) => {
        if (result.success) toast.success('Item activated');
        else toast.error(result.error ?? 'Failed to activate item');
      });
    }
  };

  const handleDeactivate = (item: ServiceCatalogItem) => {
    if (onDeactivate) {
      onDeactivate(item.id).then((result) => {
        if (result.success) toast.success('Item deactivated');
        else toast.error(result.error ?? 'Failed to deactivate item');
      });
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xl">Service Catalog</CardTitle>
        {onCreate && (
          <Button onClick={onCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Add Catalog Item
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {/* Filters */}
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-4 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by code or name..."
              value={searchQuery}
              onChange={handleSearchChange}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={handleStatusFilterChange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="true">Active</SelectItem>
              <SelectItem value="false">Inactive</SelectItem>
            </SelectContent>
          </Select>
          <Select value={professionFilter} onValueChange={handleProfessionFilterChange}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Profession" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Professions</SelectItem>
              {professions.map(p => (
                <SelectItem key={p.id} value={p.id}>
                  {p.nameEn} ({p.code})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button type="submit"><Filter className="mr-2 h-4 w-4" /> Apply</Button>
        </form>

        {/* Table */}
        <div className="rounded-md border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Name (EN)</TableHead>
                <TableHead>Name (AR)</TableHead>
                <TableHead>Professions</TableHead>
                <TableHead>Requires Exam</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">Loading...</TableCell>
                </TableRow>
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No catalog items found</TableCell>
                </TableRow>
              ) : (
                items.map(item => (
                  <TableRow key={item.id} onClick={() => onRowClick?.(item)} className="cursor-pointer hover:bg-muted/50">
                    <TableCell className="font-mono font-medium">{item.code}</TableCell>
                    <TableCell>{item.nameEn}</TableCell>
                    <TableCell>{item.nameAr}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {item.professions.map(p => (
                          <Badge key={p.id} variant="outline" className="text-xs">{p.code}</Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={item.requiresPracticalExam ? 'default' : 'outline'}>
                        {item.requiresPracticalExam ? 'Yes' : 'No'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={getCatalogStatusBadgeClass(item.isActive)}>
                        {getCatalogStatusLabel(item.isActive)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {onEdit && (
                            <DropdownMenuItem onClick={() => onEdit(item)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                          )}
                          {onEdit && <DropdownMenuSeparator />}
                          {item.isActive && onDeactivate ? (
                            <DropdownMenuItem onClick={() => handleDeactivate(item)} className="text-red-600">
                              <XCircle className="mr-2 h-4 w-4" />
                              Deactivate
                            </DropdownMenuItem>
                          ) : !item.isActive && onActivate ? (
                            <DropdownMenuItem onClick={() => handleActivate(item)} className="text-green-600">
                              <CheckCircle className="mr-2 h-4 w-4" />
                              Activate
                            </DropdownMenuItem>
                          ) : null}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <span className="text-sm text-muted-foreground">
              Page {currentPage} of {totalPages} — {total} items
            </span>
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={onPageChange}
              showFirstLast
              showPrevNext
              ariaLabel="Catalog pagination"
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}