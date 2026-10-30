import {
  Box, Skeleton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { LoadingRegion } from '../../components/skeletons/LoadingRegion';
import { api } from '../../utilities/api/api';
import { useApi } from '../../utilities/hooks/useApi';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';
import { SectionHubPage } from '../hubs/SectionHubPage';

const skeletonRowCount = 8;

// Every glossary term, loaded once and filtered here without asking the API again.
export function TerminologyPage() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { data: terms, isLoading } = useApi(api.mechanics.list);
  const [filter, setFilter] = useState('');
  const shownTerms = terms && filterTerms(terms, filter);

  return (
    <SectionHubPage title="Terminology" description="The terms and mechanics of Arkheron, and what each one means.">
      <Box sx={styles.layout}>
        <Box sx={styles.controls}>
          <TextField
            type="search"
            label="Filter terms"
            value={filter}
            autoComplete="off"
            onChange={(event) => setFilter(event.target.value)}
          />
          {
            shownTerms && (
              <Typography variant="body2" sx={styles.count}>
                {shownTerms.length} {shownTerms.length === 1 ? 'term' : 'terms'}
              </Typography>
            )
          }
        </Box>
        <Box sx={styles.terms}>
          {
            shownTerms
              ? (
                  <TermTable>
                    {
                      shownTerms.length > 0
                        ? shownTerms.map((term) => (
                            <TableRow key={term.name} sx={styles.row}>
                              <TableCell component="th" scope="row" sx={styles.term}>{term.name}</TableCell>
                              <TableCell sx={styles.definition}>{term.definition}</TableCell>
                            </TableRow>
                          ))
                        : (
                            <TableRow sx={styles.row}>
                              <TableCell colSpan={2} sx={styles.empty}>
                                No terms match your filter.
                              </TableCell>
                            </TableRow>
                          )
                    }
                  </TermTable>
                )
              : isLoading
                ? <TermTableSkeleton />
                : null
          }
        </Box>
      </Box>
    </SectionHubPage>
  );
}

function TermTable({ children }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <TableContainer sx={styles.frame}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell sx={[styles.heading, styles.termColumn]}>Term</TableCell>
            <TableCell sx={styles.heading}>Definition</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>{children}</TableBody>
      </Table>
    </TableContainer>
  );
}

function TermTableSkeleton() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <LoadingRegion label="Loading terms">
      <TermTable>
        {
          Array.from({ length: skeletonRowCount }, (_, index) => (
            <TableRow key={index} sx={styles.row}>
              <TableCell sx={styles.term}><Skeleton variant="text" sx={styles.termSkeleton} /></TableCell>
              <TableCell sx={styles.definition}>
                <Skeleton variant="text" />
                <Skeleton variant="text" sx={styles.lineSkeleton} />
              </TableCell>
            </TableRow>
          ))
        }
      </TermTable>
    </LoadingRegion>
  );
}

// The terms whose name contains the text, ignoring case.
function filterTerms(terms, text) {
  const query = text.trim().toLowerCase();
  return terms.filter((term) => term.name.toLowerCase().includes(query));
}

function getStyles(theme) {
  const { headerHeight } = theme.tokens.layout;
  const cell = {
    px: { xs: 1.5, sm: 2 },
    py: 1.5,
    verticalAlign: 'top',
    borderBottom: `1px solid ${theme.palette.divider}`,
  };

  return {
    // The filter comes first on phones. Wider screens put it to the right, where it stays in view
    // as the table scrolls past.
    layout: {
      display: 'flex',
      flexDirection: { xs: 'column', md: 'row' },
      alignItems: { md: 'flex-start' },
      gap: 1.5,
    },
    controls: {
      ...entrance(theme, 0),
      display: 'flex',
      flexDirection: 'column',
      gap: 1,
      p: 2,
      bgcolor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
      order: { md: 2 },
      flex: { md: '1 1 0' },
      position: { md: 'sticky' },
      top: { md: `calc(${headerHeight}px + ${theme.spacing(2)})` },
    },
    count: {
      color: theme.palette.text.secondary,
    },
    terms: {
      ...entrance(theme, 1),
      order: { md: 1 },
      flex: { md: '3 1 0' },
      minWidth: 0,
    },
    frame: {
      bgcolor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
    },
    heading: {
      ...cell,
      typography: 'overline',
      py: 1,
      bgcolor: theme.palette.background.default,
      color: theme.palette.text.secondary,
    },
    termColumn: {
      width: { xs: '35%', md: '25%' },
    },
    row: {
      '&:last-child > *': {
        borderBottom: 0,
      },
    },
    // Gold, like the mechanic chips on items and abilities.
    term: {
      ...cell,
      typography: 'h6',
      color: theme.palette.secondary.main,
      overflowWrap: 'anywhere',
    },
    definition: {
      ...cell,
      typography: 'body2',
      color: theme.palette.text.primary,
    },
    empty: {
      ...cell,
      typography: 'body2',
      color: theme.palette.text.secondary,
    },
    termSkeleton: {
      width: '70%',
    },
    lineSkeleton: {
      width: '60%',
    },
  };
}
