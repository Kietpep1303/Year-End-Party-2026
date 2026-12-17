// Import enums.
import { PrizeTier } from '../enums/prizes/prizeTier.enum';

export const PRIZE_NAME_MAX_LENGTH = 80;

// The tiers from the top, and the name a tier shows while it has no name of its own.
export const PRIZE_TIERS_IN_ORDER: PrizeTier[] = [PrizeTier.Special, PrizeTier.First, PrizeTier.Second, PrizeTier.Third, PrizeTier.Fourth, PrizeTier.Consolation];

export const PRIZE_DEFAULT_NAMES: Record<PrizeTier, string> = {
    [PrizeTier.Special]: 'Special Prize',
    [PrizeTier.First]: 'First Prize',
    [PrizeTier.Second]: 'Second Prize',
    [PrizeTier.Third]: 'Third Prize',
    [PrizeTier.Fourth]: 'Fourth Prize',
    [PrizeTier.Consolation]: 'Consolation Prize',
};
