import { Box, Typography } from '@mui/material';
import { ChangeList } from '../changelog/ChangeList';

export function BuildChanges({ patch, subjects }) {
  const styles = getStyles();

  return (
    <Box>
      <Typography variant="overline" component="p">Changed since patch {patch}</Typography>
      <Box component="ul" sx={styles.subjects}>
        {
          subjects.map((subject) => (
            <Box component="li" key={`${subject.kind}-${subject.slug}`} sx={styles.subject}>
              <Typography variant="h6" component="p">{subject.name}</Typography>
              <ChangeList changes={subject.changes} subjectKind={subject.kind} isCompact />
            </Box>
          ))
        }
      </Box>
    </Box>
  );
}

function getStyles() {
  return {
    subjects: {
      display: 'flex',
      flexDirection: 'column',
      m: 0,
      p: 0,
      listStyle: 'none',
      gap: 1.5,
      mt: 0.5,
    },
    subject: {
      display: 'flex',
      flexDirection: 'column',
      gap: 0.5,
    },
  };
}
