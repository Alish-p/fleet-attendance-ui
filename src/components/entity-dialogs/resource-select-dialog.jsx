import { useRef, useMemo, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import InputAdornment from '@mui/material/InputAdornment';

import { useDebounce } from 'src/hooks/use-debounce';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { LoadingSpinner } from 'src/components/loading-spinner';
import { SearchNotFound } from 'src/components/search-not-found';

import { useInfiniteResourceList } from 'src/query/use-resource';

// ----------------------------------------------------------------------

const ITEM_HEIGHT = 64;

/**
 * Shared debounced-search + infinite-scroll picker dialog matching
 * transport-rewrite's Kanban selection dialogs.
 */
export function ResourceSelectDialog({
  open,
  onClose,
  title,
  queryKey,
  endpoint,
  searchPlaceholder = 'Search...',
  queryParams = {},
  formatSearch,
  selectedId = null,
  selectedIds = [],
  multiple = false,
  headerChips = null,
  onSelect,
  renderItemContent,
  rowsPerPage = 50,
}) {
  const sentinelRef = useRef(null);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    if (open) {
      setSearch('');
    }
  }, [open]);

  const mergedParams = useMemo(
    () => ({
      ...queryParams,
      search: debouncedSearch || undefined,
      rowsPerPage,
    }),
    [queryParams, debouncedSearch, rowsPerPage]
  );

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useInfiniteResourceList(queryKey, endpoint, mergedParams, {
      enabled: open,
    });

  const items = useMemo(
    () => (data ? data.pages.flatMap((page) => page.results || []) : []),
    [data]
  );
  const total = data?.pages?.[0]?.total || 0;

  useEffect(() => {
    if (!open || !hasNextPage || isFetchingNextPage) return undefined;
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          fetchNextPage();
        }
      },
      { threshold: 0 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [open, hasNextPage, isFetchingNextPage, fetchNextPage, items.length]);

  const handleSearchChange = useCallback(
    (event) => {
      const next = formatSearch ? formatSearch(event.target.value) : event.target.value;
      setSearch(next);
    },
    [formatSearch]
  );

  const handleSelectItem = useCallback(
    (item) => {
      onSelect(item);
      if (!multiple) {
        onClose();
      }
    },
    [multiple, onSelect, onClose]
  );

  const isNotFound = !isLoading && items.length === 0 && debouncedSearch.trim().length > 0;
  const isEmpty = !isLoading && items.length === 0 && debouncedSearch.trim().length === 0;

  return (
    <Dialog fullWidth maxWidth="xs" open={open} onClose={onClose}>
      <DialogTitle
        sx={{ pb: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
      >
        <Box>
          {title}{' '}
          <Typography component="span" sx={{ color: 'text.secondary' }}>
            ({total})
          </Typography>
        </Box>
        {headerChips && (
          <Stack direction="row" spacing={0.75} alignItems="center">
            {headerChips}
          </Stack>
        )}
      </DialogTitle>

      <Box sx={{ px: 3, py: 2 }}>
        <TextField
          fullWidth
          autoFocus
          size="small"
          value={search}
          onChange={handleSearchChange}
          placeholder={searchPlaceholder}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} />
              </InputAdornment>
            ),
          }}
        />
      </Box>

      <DialogContent sx={{ p: 0 }}>
        {isLoading ? (
          <LoadingSpinner sx={{ height: ITEM_HEIGHT * 6 }} />
        ) : isNotFound ? (
          <Box sx={{ p: 3 }}>
            <SearchNotFound query={search} sx={{ mt: 3, mb: 6 }} />
          </Box>
        ) : isEmpty ? (
          <Box
            sx={{
              height: ITEM_HEIGHT * 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              px: 3,
            }}
          >
            <Typography variant="body2" color="text.secondary">
              No records found.
            </Typography>
          </Box>
        ) : (
          <Scrollbar sx={{ height: ITEM_HEIGHT * 6, px: 2.5 }}>
            <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
              {items.map((item) => {
                const isSelected = multiple
                  ? selectedIds.includes(item._id)
                  : selectedId === item._id;

                return (
                  <Box
                    component="li"
                    key={item._id}
                    sx={{
                      gap: 2,
                      display: 'flex',
                      height: ITEM_HEIGHT,
                      alignItems: 'center',
                    }}
                  >
                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>{renderItemContent(item)}</Box>

                    <Button
                      size="small"
                      color={isSelected ? 'primary' : 'inherit'}
                      onClick={() => handleSelectItem(item)}
                      startIcon={
                        <Iconify
                          width={16}
                          icon={isSelected ? 'eva:checkmark-fill' : 'mingcute:add-line'}
                          sx={{ mr: -0.5 }}
                        />
                      }
                      sx={{ flexShrink: 0 }}
                    >
                      {isSelected ? 'Selected' : 'Select'}
                    </Button>
                  </Box>
                );
              })}

              <Box
                ref={sentinelRef}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: hasNextPage ? ITEM_HEIGHT : 16,
                }}
              >
                {isFetchingNextPage && <LoadingSpinner />}
              </Box>
            </Box>
          </Scrollbar>
        )}
      </DialogContent>
    </Dialog>
  );
}
