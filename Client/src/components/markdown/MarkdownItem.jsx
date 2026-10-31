import { useRef, useState } from 'react';
import { Box, ClickAwayListener, Link, Skeleton, Tooltip } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { useAppContext } from '../../utilities/hooks/useAppContext';
import { useTheme } from '../../utilities/hooks/useTheme';
import { ItemCard } from '../cards/ItemCard';
import { getItemIcon } from '../../utilities/game/gameArt';

// An @item:slug in a guide: the item's icon and name in a box that links to the item, with its
// card in a tooltip. A slug that isn't an item shows as the text typed.
export function MarkdownItem({ slug, children }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { items, eternals, isLoading } = useAppContext();
  const item = items?.find((candidate) => candidate.slug === slug);
  const eternal = eternals?.find((candidate) => candidate.slug === item?.eternalSlug);
  const iconUrl = getItemIcon(slug);
  const [isOpen, setIsOpen] = useState(false);
  const tapState = useRef({ isTouch: false, wasOpen: false });

  function handlePointerDown(event) {
    tapState.current = { isTouch: event.pointerType === 'touch', wasOpen: isOpen };
  }

  function handleClick(event) {
    if (tapState.current.isTouch && !tapState.current.wasOpen) {
      event.preventDefault();
      setIsOpen(true);
    }
  }

  return item
    ? (
        <ClickAwayListener onClickAway={() => setIsOpen(false)}>
          <Tooltip
            title={<ItemCard item={item} eternalName={eternal?.name} />}
            placement="top"
            open={isOpen}
            onOpen={() => setIsOpen(true)}
            onClose={() => setIsOpen(false)}
            disableTouchListener
            slotProps={{ tooltip: { sx: styles.tooltip } }}
          >
            <Link
              component={RouterLink}
              to={`/items/${item.slug}`}
              underline="none"
              sx={styles.root}
              onPointerDown={handlePointerDown}
              onClick={handleClick}
            >
              {iconUrl && <Box component="img" src={iconUrl} alt="" sx={styles.icon} />}
              {item.name}
            </Link>
          </Tooltip>
        </ClickAwayListener>
      )
    : isLoading && iconUrl
      ? <MarkdownItemSkeleton iconUrl={iconUrl} styles={styles} />
      : <>{children}</>;
}

function MarkdownItemSkeleton({ iconUrl, styles }) {
  return (
    <Box component="span" role="progressbar" aria-label="Loading item" sx={styles.root}>
      <Box component="img" src={iconUrl} alt="" sx={styles.icon} />
      <Skeleton variant="text" sx={styles.skeletonName} />
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      'display': 'inline-flex',
      'alignItems': 'center',
      'gap': 0.75,
      'verticalAlign': 'middle',
      'minHeight': theme.spacing(4),
      'px': 0.75,
      'color': theme.palette.text.primary,
      'bgcolor': theme.palette.background.paper,
      'border': `1px solid ${theme.palette.divider}`,
      'borderRadius': theme.tokens.radius.sm,
      'lineHeight': 1.2,
      '&:hover, &:focus-visible': {
        color: theme.palette.primary.main,
        borderColor: theme.palette.primary.main,
      },
    },
    icon: {
      width: theme.spacing(3),
      height: theme.spacing(3),
      objectFit: 'contain',
    },
    skeletonName: {
      width: theme.spacing(10),
    },
    // The card brings its own background and border.
    tooltip: {
      width: theme.spacing(45),
      maxWidth: 'calc(100vw - 32px)',
      p: 0,
      bgcolor: 'transparent',
      border: 'none',
      boxShadow: 'none',
      typography: 'body2',
    },
  };
}
