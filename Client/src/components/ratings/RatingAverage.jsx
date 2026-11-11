import { Box, ButtonBase, Link, Rating, Skeleton, Typography } from '@mui/material';
import { useState } from 'react';
import { api } from '../../utilities/api/api';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useTheme } from '../../utilities/hooks/useTheme';
import { useToast } from '../../utilities/hooks/useToast';
import { fade } from '../../utilities/theme/motion';

export function RatingAverage({ rating, target, targetId, noun }) {
  const theme = useTheme();
  const styles = getStyles(theme, rating.data?.average ?? 0);
  const { user } = useCurrentUser();
  const showToast = useToast();
  const [hovered, setHovered] = useState(-1);
  const summary = rating.data;
  const description = summary?.count > 0
    ? `${summary.average.toFixed(1)} (${summary.count} ${summary.count === 1 ? 'rating' : 'ratings'})`
    : 'No ratings yet';

  const canRate = Boolean(summary?.canRate && user);
  const isRated = hovered > 0 || Boolean(summary?.mine);

  async function rate(value) {
    // Clicking the star already chosen clears it in the control, but a rating can only be changed.
    if (value) {
      try {
        rating.setData(await api.ratings.set(target, targetId, value));
      }
      catch {
        // The failure is already shown, and the stars stay on the earlier rating.
      }
    }
  }

  function explain() {
    const returnUrl = encodeURIComponent(window.location.pathname + window.location.search);
    showToast(
      !user
        ? <><Link href={`/api/auth/discord/login?returnUrl=${returnUrl}`}>Sign in</Link> to rate this {noun}.</>
        : user.isBanned
          ? 'You can\'t rate while you\'re banned.'
          : `You can't rate your own ${noun}.`,
      'info',
    );
  }

  const stars = (
    <Box sx={styles.stars}>
      <Rating value={0} readOnly aria-hidden="true" sx={styles.outlines} />
      <Rating value={5} readOnly aria-hidden="true" sx={[styles.average, isRated && styles.lighter]} />
      <Rating
        name={`${target}-${targetId}-rating`}
        value={summary?.mine ?? 0}
        readOnly={!canRate}
        onChange={(_, value) => rate(value)}
        onChangeActive={(_, value) => setHovered(value)}
        sx={styles.mine}
      />
    </Box>
  );

  return (
    rating.isLoading
      ? <Skeleton role="progressbar" aria-label="Loading rating" variant="text" sx={styles.skeleton} />
      : summary
        ? (
            <Box sx={styles.root}>
              {
                canRate
                  ? stars
                  : <ButtonBase onClick={explain} aria-label={`Rate this ${noun}`} sx={styles.button}>{stars}</ButtonBase>
              }
              <Typography key={description} variant="body2" sx={styles.text}>
                {description}
              </Typography>
            </Box>
          )
        : null
  );
}

function getStyles(theme, average) {
  // How far across the stars the average reaches.
  const reach = theme.spacing(average * 3);
  const stars = {
    fontSize: theme.spacing(3),
  };

  return {
    root: {
      display: 'flex',
      alignItems: 'center',
      gap: 1,
      // Sits at the right of the header's last line, even once it wraps onto a line of its own.
      ml: 'auto',
      ...fade(theme),
    },
    // Three layers of the same stars: outlines past the average, the average's fill, and the
    // reader's rating on top.
    stars: {
      position: 'relative',
      display: 'inline-flex',
    },
    outlines: {
      ...stars,
      position: 'absolute',
      inset: 0,
      clipPath: `inset(0 0 0 ${reach})`,
      pointerEvents: 'none',
    },
    average: {
      ...stars,
      position: 'absolute',
      inset: 0,
      clipPath: `inset(0 calc(100% - ${reach}) 0 0)`,
      pointerEvents: 'none',
    },
    lighter: {
      opacity: 0.4,
    },
    // Its empty stars are left to the outlines, so they don't show across the lighter fill.
    mine: {
      ...stars,
      'position': 'relative',
      '& .MuiRating-iconEmpty': {
        opacity: 0,
      },
    },
    button: {
      borderRadius: theme.tokens.radius.sm,
    },
    // Fades in again when a new rating changes it.
    text: {
      color: theme.palette.text.secondary,
      ...fade(theme),
    },
    skeleton: {
      width: theme.spacing(18),
      ml: 'auto',
    },
  };
}
