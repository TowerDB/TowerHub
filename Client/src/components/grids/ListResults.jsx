import { Box, Link, Pagination, PaginationItem, Typography } from '@mui/material';
import { useRef } from 'react';
import { Link as RouterLink } from 'react-router';
import { usePagination } from '../../utilities/hooks/usePagination';
import { useTheme } from '../../utilities/hooks/useTheme';
import { IconTile } from '../items/IconTile';
import { LoadingRegion } from '../skeletons/LoadingRegion';
import { RowSkeleton } from '../skeletons/RowSkeleton';

// FilterGrid's grid variant. Given pages from the server, it shows the one page they hold, and the
// page controls ask for another.
export function ListResults({
  results,
  pages,
  isLoading,
  loadingLabel,
  pageSize = 20,
  resetKey,
  getKey,
  getRow,
  titleLabel,
  columns = [],
}) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const frameRef = useRef(null);
  const local = usePagination(results?.length ?? 0, pageSize, resetKey);
  const { page, pageCount, setPage } = pages ?? local;
  const eagerCount = 10;
  const pageResults = pages ? results : results?.slice((page - 1) * pageSize, page * pageSize);

  function handlePageChange(event, nextPage) {
    setPage(nextPage);
    // Scroll back into view when the user changes pages
    if (frameRef.current.getBoundingClientRect().top < 0) {
      frameRef.current.scrollIntoView({ block: 'start' });
    }
  }

  return isLoading
    ? (
        <ListResultsSkeleton
          count={pageSize}
          titleLabel={titleLabel}
          columns={columns}
          label={loadingLabel}
        />
      )
    : results
      ? (
          <Box sx={styles.root}>
            <RowCollection ref={frameRef} titleLabel={titleLabel} columns={columns} listKey={page}>
              {
                pageResults.map((result, index) => (
                  <li key={getKey(result)}>
                    <ResultRow {...getRow(result)} isEager={index < eagerCount}>
                      {
                        columns.map((column) => (
                          <Typography key={column.label} variant="body2" component="div">
                            {column.getValue(result)}
                          </Typography>
                        ))
                      }
                    </ResultRow>
                  </li>
                ))
              }
            </RowCollection>
            {
              pageCount > 1 && (
                <Pagination
                  count={pageCount}
                  page={page}
                  shape="rounded"
                  showFirstButton
                  showLastButton
                  onChange={handlePageChange}
                  renderItem={(item) => (
                    <PaginationItem
                      {...item}
                      sx={[
                        styles.pageItem,
                        isFirstOrLast(item) && styles.phoneOnly,
                        isOtherPage(item) && styles.wideOnly,
                      ]}
                    />
                  )}
                />
              )
            }
          </Box>
        )
      : null;
}

function RowCollection({ ref, titleLabel, columns, listKey, children }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const hasColumns = columns.length > 0;

  return (
    <Box ref={ref} sx={[styles.frame, hasColumns && styles.columns(columns)]}>
      {
        hasColumns && (
          <Box sx={styles.header}>
            <Typography variant="overline" component="span">{titleLabel}</Typography>
            {
              columns.map((column) => (
                <Typography key={column.label} variant="overline" component="span">
                  {column.label}
                </Typography>
              ))
            }
          </Box>
        )
      }
      <Box component="ul" key={listKey} sx={styles.rows}>{children}</Box>
    </Box>
  );
}

// A linked row: an icon and the title above an optional subtitle, then a child for each column.
function ResultRow({ to, imageUrl, title, subtitle, isEager, children }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Link component={RouterLink} to={to} underline="none" sx={styles.row}>
      <Box sx={styles.lead}>
        <IconTile src={imageUrl} isEager={isEager} />
        <Box sx={styles.text}>
          <Typography variant="h6" component="h3">{title}</Typography>
          {subtitle && <Typography variant="body2" sx={styles.subtitle}>{subtitle}</Typography>}
        </Box>
      </Box>
      {children}
    </Link>
  );
}

function ListResultsSkeleton({ count, titleLabel, columns, label }) {
  return (
    <LoadingRegion label={label}>
      <RowCollection titleLabel={titleLabel} columns={columns}>
        {
          Array.from({ length: count }, (_, index) => (
            <li key={index}><RowSkeleton cellCount={columns.length} /></li>
          ))
        }
      </RowCollection>
    </LoadingRegion>
  );
}

function isFirstOrLast(item) {
  return item.type === 'first' || item.type === 'last';
}

function isOtherPage(item) {
  return (item.type === 'page' && !item.selected) || item.type.endsWith('ellipsis');
}

function getStyles(theme) {
  const { headerHeight } = theme.tokens.layout;
  const { keyframes, duration, easing } = theme.tokens.motion;

  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 3,
    },
    frame: {
      width: '100%',
      overflowX: 'auto',
      bgcolor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
      // Clears the sticky header when a page change scrolls back up to the rows.
      scrollMarginTop: {
        xs: `calc(${headerHeight.xs}px + ${theme.spacing(2)})`,
        sm: `calc(${headerHeight.sm}px + ${theme.spacing(2)})`,
      },
    },
    // The first column takes the room the others leave. A column's width is any grid track size,
    // such as a minmax() or a share of the room (fr). Every level from the frame down to a row's
    // children shares the frame's columns, so each child lines up with its label.
    columns: (columns) => ({
      'display': 'grid',
      'gridTemplateColumns': `minmax(${theme.spacing(25)}, 1fr) ${columns.map((column) => column.width ?? 'auto').join(' ')}`,
      'columnGap': 2,
      '& > *, & > ul > li, & > ul > li > *': {
        display: 'grid',
        gridColumn: '1 / -1',
        gridTemplateColumns: 'subgrid',
      },
    }),
    // Padded like a row, so the labels line up with the rows' children.
    header: {
      px: 2,
      py: 1,
      bgcolor: theme.palette.background.default,
      borderBottom: `1px solid ${theme.palette.divider}`,
    },
    rows: {
      'm': 0,
      'p': 0,
      'listStyle': 'none',
      'animation': `${keyframes.fade} ${duration.short}ms ${easing.enter} both`,
      '& > * + *': {
        borderTop: `1px solid ${theme.palette.divider}`,
      },
    },
    // Only the title inherits its color, so only the title turns teal on hover. The column gap
    // matches the grid's, so a row lines up with its column labels.
    row: {
      'display': 'flex',
      'alignItems': 'center',
      'columnGap': 2,
      'px': 2,
      'py': 1.5,
      'color': theme.palette.text.primary,
      'transition': theme.transitions.create(['background-color', 'color']),
      '&:hover, &:focus-visible': {
        bgcolor: theme.tokens.colors.panelElevated,
        color: theme.palette.primary.main,
      },
      '& > :not(:first-child)': {
        flexShrink: 0,
        color: theme.palette.text.secondary,
      },
    },
    lead: {
      display: 'flex',
      flex: 1,
      alignItems: 'center',
      gap: 1.5,
      minWidth: 0,
    },
    text: {
      display: 'flex',
      flexDirection: 'column',
      minWidth: 0,
    },
    subtitle: {
      color: theme.palette.text.secondary,
    },
    // Flex rather than each item's own display, so the ellipsis centers like the buttons do.
    pageItem: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minWidth: theme.spacing(5.5),
      height: theme.spacing(5.5),
    },
    // A phone has room for first, previous, the current page, next and last. Wider screens swap
    // first and last for the numbers of the pages around the current one, which include them.
    phoneOnly: {
      display: { sm: 'none' },
    },
    wideOnly: {
      display: { xs: 'none', sm: 'flex' },
    },
  };
}
