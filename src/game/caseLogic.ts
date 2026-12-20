import {
  CHARACTERS,
  DEDUCTIONS,
  DOORS,
  EVIDENCE_LIST,
  SIDE_LEADS,
} from './storyData';
import {
  CharacterTrustSummary,
  DecisionFactor,
  DoorDef,
  EndingEvaluation,
  EndingId,
  EvidenceRelation,
  LocationId,
  OpenQuestion,
  SaveState,
  SideLeadStatus,
} from './types';

export function clampTrust(val: number): number {
  return Math.max(-2, Math.min(3, val));
}

export function getCharacterTrustScore(save: SaveState, charId: string): number {
  return clampTrust(save.trust?.[charId] ?? 0);
}

export function getCharacterStance(
  score: number
): 'Hostile' | 'Guarded' | 'Neutral' | 'Cooperative' | 'Allied' {
  if (score <= -2) return 'Hostile';
  if (score === -1) return 'Guarded';
  if (score === 0) return 'Neutral';
  if (score === 1) return 'Cooperative';
  return 'Allied';
}

export function applyTrustDelta(
  current: Record<string, number> | undefined,
  delta: Record<string, number> | undefined
): Record<string, number> {
  const next: Record<string, number> = { ...(current ?? {}) };
  if (!delta) return next;
  for (const [charId, change] of Object.entries(delta)) {
    next[charId] = clampTrust((next[charId] ?? 0) + change);
  }
  return next;
}

/**
 * Single source of truth for door lock evaluation across engine & UI.
 * Multiple discovery paths unlock optional secret sectors naturally.
 */
export function isDoorUnlocked(door: DoorDef, save: SaveState | null): boolean {
  if (!door.lockedBy) return true;
  if (!save) return false;
  switch (door.lockedBy) {
    case 'archive_code':
      return save.archiveUnlocked;
    case 'transit_relay':
      return save.relaySolved;
    case 'drain_hatch':
      // Accessible once you talk to Tomasz, Nadia, inspect transit, or carry the button/dictaphone
      return (
        save.flags.includes('knows_tunnel_route') ||
        save.flags.includes('knows_relay_hint') ||
        save.flags.includes('tomas_helped') ||
        save.collectedEvidence.includes('dictaphone') ||
        save.collectedEvidence.includes('maintenance_badge')
      );
    case 'safehouse_clue':
      // Unlocked via Claire's tip, the maintenance office key note, or the keycard stub
      return (
        save.collectedEvidence.includes('keycard_stub') ||
        save.collectedEvidence.includes('cellar_tag') ||
        save.flags.includes('claire_confirmed_code') ||
        save.flags.includes('found_safehouse_lead')
      );
    case 'archive_access':
      // Unlocked via Vidal's confession, the pre-signed closure dossier, executive transit pass, or coercion order
      return (
        save.flags.includes('vidal_confessed') ||
        save.flags.includes('knows_vault_key') ||
        save.collectedEvidence.includes('closure_dossier') ||
        save.collectedEvidence.includes('transit_pass') ||
        save.collectedEvidence.includes('transfer_order')
      );
    case 'newsroom_access':
      return (
        save.flags.includes('solene_gave_key') ||
        save.flags.includes('solene_trusted') ||
        save.collectedEvidence.includes('press_wire') ||
        save.collectedEvidence.includes('subject09_file') ||
        save.collectedEvidence.includes('cafe_receipt')
      );
    case 'industrial_gate':
      return (
        save.relaySolved ||
        save.collectedEvidence.includes('cryo_invoice') ||
        save.collectedEvidence.includes('convoy_plate') ||
        save.collectedEvidence.includes('maintenance_badge') ||
        save.flags.includes('knows_industrial_route')
      );
    default:
      return false;
  }
}

export function getDoorUnlockReason(door: DoorDef, save: SaveState): string | null {
  if (!door.lockedBy || !isDoorUnlocked(door, save)) return null;
  switch (door.lockedBy) {
    case 'archive_code':
      return 'Unlocked via keypad code';
    case 'transit_relay':
      return 'Unlocked via tunnel relay bypass';
    case 'drain_hatch':
      return save.collectedEvidence.includes('dictaphone')
        ? 'Unlatched using Ligne 14 clue'
        : 'Unlatched after witness lead';
    case 'safehouse_clue':
      return save.collectedEvidence.includes('cellar_tag')
        ? 'Opened with the Maintenance Office cellar tag'
        : 'Opened using Tower 18 keycard lead';
    case 'archive_access':
      return save.flags.includes('vidal_confessed')
        ? 'Opened with Vidal’s duty override'
        : 'Opened using Prefecture clearance document';
    case 'newsroom_access':
      return save.flags.includes('solene_gave_key') || save.flags.includes('solene_trusted')
        ? 'Opened with Solène Varenne’s press key'
        : 'Unlatched via redacted press lead';
    case 'industrial_gate':
      return save.relaySolved
        ? 'Opened via Ligne 14 power relay bypass'
        : 'Unlatched using Ivry coolant yard pass';
    default:
      return 'Unlocked';
  }
}

/**
 * Progressive fog-of-war discovery check for the interactive Paris 2054 City Map.
 * Secret/optional rooms remain concealed until visited, unlocked, or tipped off.
 */
export function isLocationDiscovered(locId: LocationId, save: SaveState): boolean {
  if (save.visitedLocations.includes(locId) || save.location === locId) return true;
  // Core public spine directly linked to Tour Méridien Plaza is visible as known city landmarks
  if (
    locId === 'plaza' ||
    locId === 'boulevard' ||
    locId === 'residential' ||
    locId === 'transit' ||
    locId === 'government' ||
    locId === 'rooftop'
  ) {
    return true;
  }
  if (locId === 'corporate') {
    return (
      save.archiveUnlocked ||
      save.relaySolved ||
      save.collectedEvidence.includes('keycard_stub') ||
      save.visitedLocations.includes('residential') ||
      save.visitedLocations.includes('transit')
    );
  }
  if (locId === 'seine_quai') {
    return (
      save.visitedLocations.includes('boulevard') ||
      save.visitedLocations.includes('government') ||
      save.collectedEvidence.includes('tram_receipt')
    );
  }
  if (locId === 'industrial_yard') {
    return (
      save.visitedLocations.includes('seine_quai') ||
      save.flags.includes('knows_industrial_route') ||
      save.collectedEvidence.includes('barge_manifest') ||
      save.collectedEvidence.includes('drowned_tag')
    );
  }
  if (locId === 'safehouse') {
    const door = DOORS.find((d) => d.targetLocation === 'safehouse');
    return Boolean(door && isDoorUnlocked(door, save)) || save.flags.includes('found_safehouse_lead');
  }
  if (locId === 'drain_office') {
    const door = DOORS.find((d) => d.targetLocation === 'drain_office');
    return Boolean(door && isDoorUnlocked(door, save)) || save.visitedLocations.includes('transit');
  }
  if (locId === 'archive_vault') {
    const door = DOORS.find((d) => d.targetLocation === 'archive_vault');
    return Boolean(door && isDoorUnlocked(door, save)) || save.flags.includes('knows_vault_key');
  }
  if (locId === 'press_loft') {
    const door = DOORS.find((d) => d.targetLocation === 'press_loft');
    return (
      Boolean(door && isDoorUnlocked(door, save)) ||
      save.talkedCharacters.includes('solene') ||
      save.collectedEvidence.includes('press_wire')
    );
  }
  return false;
}

export function evaluateSideLeads(save: SaveState): SideLeadStatus[] {
  return SIDE_LEADS.map((def) => {
    let progress = 0;
    let total = 0;
    if (def.requiredEvidence && def.requiredEvidence.length > 0) {
      total += def.requiredEvidence.length;
      progress += def.requiredEvidence.filter((id) => save.collectedEvidence.includes(id)).length;
    }
    if (def.requiredDeductions && def.requiredDeductions.length > 0) {
      total += def.requiredDeductions.length;
      progress += def.requiredDeductions.filter((id) => save.unlockedDeductions.includes(id)).length;
    }
    if (def.requiredAnyFlags && def.requiredAnyFlags.length > 0) {
      total += 1;
      if (def.requiredAnyFlags.some((f) => save.flags.includes(f))) {
        progress += 1;
      }
    }
    total = Math.max(total, 1);
    const completed = progress >= total;
    return { def, completed, progress, total };
  });
}

export function getNewlyCompletedLeads(prev: SaveState, next: SaveState) {
  const prevDone = new Set(evaluateSideLeads(prev).filter((l) => l.completed).map((l) => l.def.id));
  return evaluateSideLeads(next)
    .filter((l) => l.completed && !prevDone.has(l.def.id))
    .map((l) => l.def);
}

/**
 * Unobtrusive detective questions that guide exploration without railroading.
 */
export function getOpenQuestions(save: SaveState): OpenQuestion[] {
  const q: OpenQuestion[] = [];
  const has = (id: string) => save.collectedEvidence.includes(id);

  if (!has('broken_watch') || !has('metro_stub')) {
    q.push({
      id: 'q_timeline',
      question: 'Does the 23:14 metro ticket match when Dr. Sorel’s watch actually broke?',
      locationHint: 'plaza',
      priority: 'core',
    });
  }
  if (!has('shredded_rx') || !has('keycard_stub')) {
    q.push({
      id: 'q_flat',
      question: 'What was Hélène doing in Tower 18 right before the lights went out?',
      locationHint: 'residential',
      priority: 'core',
    });
  }
  if (!save.archiveUnlocked && !save.relaySolved) {
    q.push({
      id: 'q_lab_entry',
      question: 'How can I breach Meridian Halden Lab 03 — keypad code or underground relay?',
      locationHint: 'transit',
      priority: 'core',
    });
  }
  if ((save.archiveUnlocked || save.relaySolved) && !has('nocturne_drive')) {
    q.push({
      id: 'q_nocturne',
      question: 'What did Hélène seal inside the cryo-vault pedestal in Lab 03?',
      locationHint: 'corporate',
      priority: 'core',
    });
  }
  if (!has('transit_pass') || !has('closure_dossier')) {
    q.push({
      id: 'q_prefect',
      question: 'Who cleared the unmarked black sedan through the 13th arrondissement cordon?',
      locationHint: 'government',
      priority: 'core',
    });
  }

  // Optional investigative threads
  if (!has('transfer_order') && !save.flags.includes('vidal_motive_known')) {
    q.push({
      id: 'q_vidal',
      question: 'Why did Inspector Vidal agree to sign off before dawn?',
      locationHint: 'drain_office',
      priority: 'optional',
    });
  }
  if (!save.visitedLocations.includes('safehouse') || !has('sorel_cassette')) {
    q.push({
      id: 'q_safehouse',
      question: 'Why did Hélène keep a hidden cellar room beneath Rue Gaudriot?',
      locationHint: 'safehouse',
      priority: 'optional',
    });
  }
  if (!save.visitedLocations.includes('archive_vault') || !has('subject09_file')) {
    q.push({
      id: 'q_subject09',
      question: 'Who vanished from Cohort Fourteen before Dr. Sorel refused to sign?',
      locationHint: 'archive_vault',
      priority: 'optional',
    });
  }
  if (!save.visitedLocations.includes('press_loft') || !has('lucile_notebook')) {
    q.push({
      id: 'q_press',
      question: 'What story was Lucile Renaud drafting before Le Méridien Libre shuttered her desk?',
      locationHint: 'boulevard',
      priority: 'optional',
    });
  }
  if (!save.visitedLocations.includes('industrial_yard') || !has('cryo_invoice')) {
    q.push({
      id: 'q_cooling',
      question: 'Where did Sector 02 divert its reserve cryo-coolant lines along the Seine?',
      locationHint: 'seine_quai',
      priority: 'optional',
    });
  }

  return q;
}

export function getDiscoveredRelations(evId: string, save: SaveState): Array<{
  rel: EvidenceRelation;
  targetTitle: string;
  discovered: boolean;
}> {
  const ev = EVIDENCE_LIST.find((e) => e.id === evId);
  if (!ev || !ev.relations) return [];
  return ev.relations.map((rel) => {
    const target = EVIDENCE_LIST.find((e) => e.id === rel.targetId);
    return {
      rel,
      targetTitle: target?.title ?? rel.targetId,
      discovered: save.collectedEvidence.includes(rel.targetId),
    };
  });
}

/**
 * Provides clear, non-spoiler deduction feedback when a player links two items.
 */
export function computeDeductionFeedback(
  evAId: string,
  evBId: string,
  save: SaveState
): { matched?: string; message: string; kind: 'exact' | 'related' | 'mismatch' } {
  const exact = DEDUCTIONS.find(
    (d) =>
      (d.pair[0] === evAId && d.pair[1] === evBId) ||
      (d.pair[0] === evBId && d.pair[1] === evAId)
  );
  if (exact) {
    if (save.unlockedDeductions.includes(exact.id)) {
      return { matched: exact.id, message: `Already confirmed: ${exact.title}.`, kind: 'exact' };
    }
    return { matched: exact.id, message: `Connection verified — ${exact.title}.`, kind: 'exact' };
  }

  const a = EVIDENCE_LIST.find((e) => e.id === evAId);
  const b = EVIDENCE_LIST.find((e) => e.id === evBId);
  if (!a || !b) {
    return { message: 'Select two pieces of evidence to compare.', kind: 'mismatch' };
  }

  // Check if either item links to the other through narrative relations
  const directRel =
    a.relations?.find((r) => r.targetId === b.id) ?? b.relations?.find((r) => r.targetId === a.id);
  if (directRel) {
    return {
      message: `These clues are linked (${directRel.kind}): ${directRel.note} Try pairing one with another item on the board for a formal deduction.`,
      kind: 'related',
    };
  }

  // Check if either item still belongs to an unconfirmed deduction
  const aOpen = DEDUCTIONS.some((d) => !save.unlockedDeductions.includes(d.id) && d.pair.includes(a.id));
  const bOpen = DEDUCTIONS.some((d) => !save.unlockedDeductions.includes(d.id) && d.pair.includes(b.id));
  if (a.category === b.category && (aOpen || bOpen)) {
    return {
      message: `Both are ${a.category} clues, yet they don’t establish the same contradiction. Compare across timeline, agency, or location.`,
      kind: 'mismatch',
    };
  }
  if (aOpen && !bOpen) {
    return {
      message: `${a.title} still has an unresolved link — pair it with a clue tied to the same suspect or event.`,
      kind: 'mismatch',
    };
  }
  if (bOpen && !aOpen) {
    return {
      message: `${b.title} still has an unresolved link — pair it with a clue tied to the same suspect or event.`,
      kind: 'mismatch',
    };
  }
  return {
    message: 'No formal contradiction between these two clues yet. Keep sweeping unexplored sectors.',
    kind: 'mismatch',
  };
}

/**
 * Transparent consequence evaluation used in both CloseCaseModal (preview)
 * and CaseClosedOverlay (final retrospective breakdown & epilogue variations).
 */
export function evaluateEndingConsequences(endingId: EndingId, save: SaveState): EndingEvaluation {
  const coreEvidence = EVIDENCE_LIST.filter((e) => !e.optional);
  const optionalEvidence = EVIDENCE_LIST.filter((e) => Boolean(e.optional));
  const coreEvidenceCount = coreEvidence.filter((e) => save.collectedEvidence.includes(e.id)).length;
  const optionalEvidenceCount = optionalEvidence.filter((e) => save.collectedEvidence.includes(e.id)).length;
  const leadStatuses = evaluateSideLeads(save);
  const completedLeadsCount = leadStatuses.filter((l) => l.completed).length;
  const contradictionsCount = save.exposedContradictions?.length ?? 0;

  const trustSummary: CharacterTrustSummary[] = CHARACTERS.filter(
    (c) => save.talkedCharacters.includes(c.id) || (save.trust?.[c.id] ?? 0) !== 0
  ).map((c) => {
    const score = getCharacterTrustScore(save, c.id);
    return {
      id: c.id,
      name: c.name,
      role: c.role,
      score,
      stance: getCharacterStance(score),
    };
  });

  const factors: DecisionFactor[] = [];
  const epilogueAddons: string[] = [];

  // Evidence thoroughness
  if (coreEvidenceCount >= coreEvidence.length - 2) {
    factors.push({
      label: 'Thorough Core File',
      impact: 'positive',
      detail: `${coreEvidenceCount}/${coreEvidence.length} core clues secured — strong evidentiary chain.`,
    });
  } else {
    factors.push({
      label: 'Thin Core Record',
      impact: 'negative',
      detail: `Only ${coreEvidenceCount}/${coreEvidence.length} core clues logged — gaps remain in the official chronology.`,
    });
  }

  // Optional depth
  if (optionalEvidenceCount >= 4) {
    factors.push({
      label: 'Deep Optional Investigation',
      impact: 'positive',
      detail: `Recovered ${optionalEvidenceCount}/${optionalEvidence.length} hidden/optional items across secret sectors.`,
    });
  } else if (optionalEvidenceCount === 0) {
    factors.push({
      label: 'Side Leads Untouched',
      impact: 'neutral',
      detail: 'You bypassed the hidden rooms and personal records beneath Rue Gaudriot and the Prefecture.',
    });
  } else {
    factors.push({
      label: 'Partial Hidden File',
      impact: 'neutral',
      detail: `Logged ${optionalEvidenceCount}/${optionalEvidence.length} optional clues from secondary sectors.`,
    });
  }

  // Contradictions
  if (contradictionsCount >= 3) {
    factors.push({
      label: 'Witness Stories Broken',
      impact: 'positive',
      detail: `Exposed ${contradictionsCount} direct contradictions during interrogation.`,
    });
  } else if (contradictionsCount >= 1) {
    factors.push({
      label: 'Partial Confrontation',
      impact: 'neutral',
      detail: `Challenged ${contradictionsCount} witness statement${contradictionsCount > 1 ? 's' : ''} with physical proof.`,
    });
  }

  // Character-specific consequences & epilogue variations
  const vidalTrust = getCharacterTrustScore(save, 'vidal');
  const claireTrust = getCharacterTrustScore(save, 'claire');
  const tomasTrust = getCharacterTrustScore(save, 'tomas');
  const hasSubject09 = save.collectedEvidence.includes('subject09_file');
  const hasSafehouse = save.collectedEvidence.includes('sorel_cassette');
  const hasCharter = save.collectedEvidence.includes('charter_draft');
  const hasTransfer = save.collectedEvidence.includes('transfer_order');
  const hasMoreau = save.talkedCharacters.includes('moreau');

  if (save.flags.includes('vidal_confessed') || hasTransfer) {
    if (endingId === 'black_veil') {
      if (vidalTrust >= 1) {
        factors.push({
          label: 'Vidal Turned Witness',
          impact: 'positive',
          detail: 'You earned Vidal’s trust after exposing his coerced transfer order.',
        });
        epilogueAddons.push(
          'Inspector Marcel Vidal quietly turned over his signed dispatch log to the examining magistrate, trading his badge for immunity and sparing Tower 18’s witnesses.'
        );
      } else {
        factors.push({
          label: 'Vidal Implicated Without Mercy',
          impact: 'neutral',
          detail: 'Vidal confessed under pressure, but left the precinct feeling cornered rather than protected.',
        });
        epilogueAddons.push(
          'Marcel Vidal was suspended pending internal review. He left a blank sheet beside his cigarette case on your desk and never called back.'
        );
      }
    } else if (endingId === 'scapegoat') {
      epilogueAddons.push(
        'Though Mercier took the fall, Vidal requested an immediate transfer out of Homicide — unable to meet your gaze in the morning corridor.'
      );
    } else {
      epilogueAddons.push(
        'Knowing you had the transfer order and still signed the quiet report, Vidal burned the copy behind the garage grate at sunrise.'
      );
    }
  } else {
    factors.push({
      label: 'Vidal’s Motive Unresolved',
      impact: 'neutral',
      detail: 'You never uncovered the coercion order hanging over your partner.',
    });
  }

  if (hasSubject09 || hasMoreau) {
    if (endingId === 'black_veil') {
      factors.push({
        label: 'Cohort Fourteen Named',
        impact: 'positive',
        detail: 'Étienne Moreau and the Subject 09 file tie Nocturne back to its first vanished witness.',
      });
      epilogueAddons.push(
        'Because you recovered Subject 09’s sealed folder, the magistrate reopened all thirteen prior “relocations” dating back to 2049.'
      );
    } else {
      factors.push({
        label: 'Subject 09 Left Sealed',
        impact: 'negative',
        detail: 'You uncovered Cohort Fourteen’s missing clerk — yet your verdict left their archive closed.',
      });
      epilogueAddons.push(
        'Down in the Prefecture basement, Étienne Moreau waited two hours for a court summons that never arrived, then quietly relocked drawer fourteen.'
      );
    }
  }

  if (hasSafehouse) {
    if (endingId === 'black_veil') {
      factors.push({
        label: 'Sorel’s Contingency Preserved',
        impact: 'positive',
        detail: 'Her cellar cassette proved she stayed in Paris deliberately to protect the evidence.',
      });
      epilogueAddons.push(
        'Hélène’s cellar tape became the centerpiece of the Senate broadcast — her calm voice describing the night she chose not to run.'
      );
    } else if (endingId === 'scapegoat') {
      epilogueAddons.push(
        'The hidden radio in Rue Gaudriot went silent after Mercier’s arrest; whoever stayed on the frequency never answered again.'
      );
    }
  }

  if (hasCharter) {
    epilogueAddons.push(
      endingId === 'black_veil'
        ? 'The 2049 annotated charter shattered Delacroix’s claim that he knew nothing of Halden’s memory protocols.'
        : 'The original 2049 Neuro-Ethics draft remained buried in the Prefecture vault, its penciled margin notes unread.'
    );
  }

  if (claireTrust >= 2 && endingId !== 'quiet_departure') {
    epilogueAddons.push(
      'Claire Beaumont kept reporters away from Tower 18’s stairwell so Hélène’s studio could be sealed intact as court evidence.'
    );
  } else if (tomasTrust >= 2 && endingId === 'black_veil') {
    epilogueAddons.push(
      'Tomasz Kowal handed investigators the unedited substation relay logs, clearing his own record after months of silent pressure.'
    );
  }

  const soleneTrust = getCharacterTrustScore(save, 'solene');
  const hasPressNotebook = save.collectedEvidence.includes('lucile_notebook');
  const hasCoolant = save.collectedEvidence.includes('cryo_invoice');
  if (hasPressNotebook || save.talkedCharacters.includes('solene')) {
    if (endingId === 'black_veil') {
      factors.push({
        label: 'Free Press Secured',
        impact: 'positive',
        detail:
          soleneTrust >= 1
            ? 'Solène Varenne ran Lucile Renaud’s finished draft alongside Drive NOCTURNE before dawn.'
            : 'Le Méridien Libre verified the 2051 press notes against the vault archive.',
      });
      epilogueAddons.push(
        'By 05:30, Solène Varenne unlocked the shuttered presses along Boulevard Saint-Méridien and printed Lucile Renaud’s byline above the fold.'
      );
    } else if (endingId === 'quiet_departure') {
      epilogueAddons.push(
        'Solène Varenne waited until noon for your promised call — then locked the newsroom loft a second time.'
      );
    }
  }
  if (hasCoolant && endingId === 'black_veil') {
    epilogueAddons.push(
      'Energy auditors traced Ivry Sector 02’s diverted cryo-conduits straight beneath Pont de l’Éclipse, sealing Halden’s subterranean vaults permanently.'
    );
  }

  // Overlooked core evidence highlights
  const overlookedEvidence = coreEvidence
    .filter((e) => !save.collectedEvidence.includes(e.id))
    .slice(0, 4)
    .map((e) => e.title);

  let outcomeLabel = 'Official Closure';
  let headline = 'The city keeps its silence.';
  if (endingId === 'quiet_departure') {
    outcomeLabel = hasSafehouse || hasSubject09 ? 'Complicit Silence' : 'Quiet Closure';
    headline =
      hasSafehouse || hasSubject09
        ? 'You saw beneath the veneer — and still stamped the file shut.'
        : 'You honored the Prefecture’s deadline without opening the deeper file.';
  } else if (endingId === 'scapegoat') {
    outcomeLabel = hasCharter || hasSubject09 ? 'Measured Compromise' : 'Partial Justice';
    headline =
      hasCharter || hasSubject09
        ? 'Mercier answered for the crime while the higher signatures survived.'
        : 'One culprit fell inside Lab 03; the executive corridor stayed intact.';
  } else {
    outcomeLabel =
      completedLeadsCount >= 3 && contradictionsCount >= 2
        ? 'Complete Reckoning'
        : completedLeadsCount >= 1 || optionalEvidenceCount >= 3
          ? 'Damning Exposure'
          : 'Unsealed Truth';
    headline =
      completedLeadsCount >= 3
        ? 'Every hidden room, witness turn, and contradiction held up before sunrise.'
        : 'Nocturne broke into print — though some private motives remain in shadow.';
  }

  return {
    endingId,
    outcomeLabel,
    headline,
    factors,
    epilogueAddons,
    trustSummary,
    coreEvidenceCount,
    coreEvidenceTotal: coreEvidence.length,
    optionalEvidenceCount,
    optionalEvidenceTotal: optionalEvidence.length,
    contradictionsCount,
    completedLeadsCount,
    totalLeadsCount: leadStatuses.length,
    overlookedEvidence,
  };
}
