/**
 * src/features/services/components/ServiceCardsTable.tsx
 * ------------------------------------------------------------------
 * Service Cards table (read-only monitor for published provider services).
 */

'use client';

import { useState, useCallback } from 'react';
import { Search, Filter, Eye, MoreHorizontal } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Pagination } from '@/components/ui/pagination';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { getCardStatusBadgeClass, type ServiceCard } from '../hooks/useServices';
import type { ServiceCardListParams } from '../types';

interface ServiceCardsTableProps {
  cards: ServiceCard[];
  currentPage: number;
  total: number;
  onPageChange: (page: number) => void;
  onFilterChange: (filters: ServiceCardListParams) => void;
  initialFilters: ServiceCardListParams;
  isLoading: boolean;
  onRowClick?: (card: ServiceCard) => void;
}

export function ServiceCardsTable({
  cards,
  currentPage,
  total,
  onPageChange,
  onFilterChange,
  initialFilters,
  isLoading,
  onRowClick,
}: ServiceCardsTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<NonNullable<ServiceCardListParams['status']>>(initialFilters.status || 'all');
  const [catalogFilter, setCatalogFilter] = useState(initialFilters.catalogId || '');
  const [providerFilter, setProviderFilter] = useState(initialFilters.providerId || '');
  const [selectedCard, setSelectedCard] = useState<ServiceCard | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const handleFilterChange = useCallback(() => {
    onFilterChange({
      status: statusFilter !== 'all' ? statusFilter : undefined,
      catalogId: catalogFilter && catalogFilter !== 'all' ? catalogFilter : undefined,
      providerId: providerFilter && providerFilter !== 'all' ? providerFilter : undefined,
      page: 1,
    });
  }, [onFilterChange, statusFilter, catalogFilter, providerFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleFilterChange();
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Service Cards (Read-Only Monitor)</CardTitle>
      </CardHeader>
      <CardContent>
        {/* Filters */}
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-4 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as NonNullable<ServiceCardListParams['status']>)}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="unpublished">Unpublished</SelectItem>
            </SelectContent>
          </Select>
          <Select value={catalogFilter} onValueChange={setCatalogFilter}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Catalog" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Catalogs</SelectItem>
            </SelectContent>
          </Select>
          <Select value={providerFilter} onValueChange={setProviderFilter}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Provider" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Providers</SelectItem>
            </SelectContent>
          </Select>
          <Button type="submit"><Filter className="mr-2 h-4 w-4" /> Apply</Button>
        </form>

        {/* Table */}
        <div className="rounded-md border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title (EN)</TableHead>
                <TableHead>Title (AR)</TableHead>
                <TableHead>Provider</TableHead>
                <TableHead>Catalog</TableHead>
                <TableHead>Price (EGP)</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Published At</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8">Loading...</TableCell>
                </TableRow>
              ) : cards.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">No service cards found</TableCell>
                </TableRow>
              ) : (
                cards.map(card => (
                  <TableRow key={card.id} onClick={() => onRowClick?.(card)} className="cursor-pointer hover:bg-muted/50">
                    <TableCell>{card.titleEn}</TableCell>
                    <TableCell>{card.titleAr}</TableCell>
                    <TableCell>
                      {card.provider ? (
                        <span>{card.provider.fullName}</span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {card.catalog ? (
                        <span className="font-mono">{card.catalog.code}</span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {card.price ? (
                        <span className="font-mono">{card.price.toLocaleString()} EGP</span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {card.durationMinutes ? (
                        <span>{card.durationMinutes} min</span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge className={getCardStatusBadgeClass(card.status)}>
                        {card.status.charAt(0).toUpperCase() + card.status.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {card.publishedAt ? (
                        <span>{new Date(card.publishedAt).toLocaleDateString()}</span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => { setSelectedCard(card); setDetailOpen(true); }}>
                            <Eye className="mr-2 h-4 w-4" />
                            View Details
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
              ariaLabel="Cards pagination"
            />
          </div>
        )}
      </CardContent>

      {/* Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Service Card Details</DialogTitle>
          </DialogHeader>
          {selectedCard && (
            <div className="space-y-4 py-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">Title (EN)</p>
                  <p className="font-medium">{selectedCard.titleEn}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Title (AR)</p>
                  <p className="font-medium">{selectedCard.titleAr}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Provider</p>
                  <p>{selectedCard.provider?.fullName || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Catalog</p>
                  <p>{selectedCard.catalog?.code || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Price</p>
                  <p>{selectedCard.price ? `${selectedCard.price.toLocaleString()} EGP` : '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Duration</p>
                  <p>{selectedCard.durationMinutes ? `${selectedCard.durationMinutes} min` : '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Status</p>
                  <Badge className={getCardStatusBadgeClass(selectedCard.status)}>
                    {selectedCard.status.charAt(0).toUpperCase() + selectedCard.status.slice(1)}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Published At</p>
                  <p>{selectedCard.publishedAt ? new Date(selectedCard.publishedAt).toLocaleString() : '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Created At</p>
                  <p>{new Date(selectedCard.createdAt).toLocaleString()}</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}