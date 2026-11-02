// Shown once, above the first monster of each kind.
export const monsterKinds = {
  Remnant: 'The most common monstrosity is a remnant. Remnants are predatory, primal, and single minded in their pursuit of other Echoes. Having no memories left of their own, they huddle in packs like beasts, reacting to the slightest noise or disturbance with panicked aggression. They are Echoes that have been broken by the Tower, who subsist with faded memory and a small kindling of emotion. They are purely reactionary, instinctual, and lost.',
  Tormentor: 'Tormentors are aberrations whose powerful Anchors have been warped, twisted, and mangled. Each tormentor wields a singular power that comprises their entire being. They are creatures without complexity, an organism tainted and ruled by one remaining memory or feeling.',
  Destroyer: 'Destroyers do not experience pain, empathy, or grief. They have given up the ability to feel. These unstoppable juggernauts drift through the Tower, emerging from their slumber when prey nears them. They respond to movement and will hunt for a time, before losing interest. They have no allies and cannot be fought, only avoided. Much like Eternals, they have found clarity in their strange transformation, and with that clarity has come incredible power. Destroyers are the ultimate unkillable threat, and can be lured by desperate or savvy echoes to cause chaos inside the Tower.',
};

export const monsterEntries = [
  {
    file: 'Remnants',
    name: 'Remnants',
    kind: 'Remnant',
    tagline: 'The common husks that roam the tower, attacking eternals and echoes they come across.',
    tactics: 'There are 2 types of remnants: the melee and the ranged. Both are slow and weak. Melee remnants are the weaker of the two, and they generally pose little threat. They will swarm you, but they are easily cut down. Ranged remnants are a bit more of an annoyance. They have slightly more health and shoot projectiles at you. This is really only an issue right at the start of the game when you\'re looting in a hot zone.',
    counter: 'Remnants are not really a threat and they die easily, so no special tactics are required to deal with them.',
  },
  {
    file: 'Oracle',
    name: 'Oracle',
    kind: 'Tormentor',
    tagline: 'A monster that fights from a distance and will run from close combat.',
    tactics: 'An oracle is the weakest of the elite monsters, but that doesn\'t mean it isn\'t dangerous. Its beam attack packs a massive punch and will kill you very quickly if it catches you off guard. If you approach an oracle in close combat, they will run away to create space before charging their next beam. The time between attacks is fairly long, so as long as you\'re paying attention, they won\'t be much of a threat.',
    counter: 'The oracle\'s beam attack is very powerful, but easily avoidable. After a couple matches you\'ll learn the timing and be able to dodge it. If you\'re out of stamina, it can also be avoided by sprinting sideways or simply out ranging it. With the long wind-up, the oracle will never hit you if you simply run away.',
  },
  {
    file: 'Scorcher',
    name: 'Scorcher',
    kind: 'Tormentor',
    tagline: 'A ranged monster whose attacks leave a pool of fire.',
    tactics: 'The scorcher\'s attacks are about as avoidable as the oracle\'s unless you\'re using melee weapons. What it lacks in mobility, it makes up for in extra health. They are more durable than Oracles, but unlike the oracles, they will not run from a fight. Their fireball attack is easily telegraphed, does a fair amount of damage up front, and it leaves a burning pool on the ground. If you approach them in close combat, they will drop a pool directly where they are standing, forcing you to either soak it, or disengage.',
    counter: 'The best counter for the scorcher is to use ranged weapons and dodge out of the way when he shoots his fireball. If you don\'t have ranged weapons, you can usually just man up and hit him. You won\'t be able to avoid taking damage, but healing items are plentiful. If you weave in and out and are too afraid to take damage from the pools, you lose valuable time.',
  },
  {
    file: 'Reaver',
    name: 'Reaver',
    kind: 'Tormentor',
    tagline: 'A fierce monster that hunts down eternals in close combat.',
    tactics: 'Reavers have a large amount of health, deal significant damage, and are very slow. But the damage is not necessarily the only thing that makes them dangerous. Their attacks inflict a brief stun, so getting hit by one in the middle of a fight can be devastating. Up close, they will perform a spinning back-swing attack, but at range, they will throw their weapon attached to a chain, and if it hits, you will be stunned and dragged back into melee range. When looting or taking portals with reavers nearby, you need to be aware of your surroundings because reaver attacks will interrupt channeled actions.',
    counter: 'The reaver alone is not a huge threat, but if you get caught in a group of them, it becomes a problem. The attacks are easily avoided, but if you get hit by multiple attacks sequentially, you will get chain stunned and die quickly.',
  },
  {
    file: 'Destroyer',
    name: 'Destroyer',
    kind: 'Destroyer',
    tagline: 'An invulnerable monster that responds to movement and will pursue any echoes or eternals in its line of sight.',
    tactics: 'While it cannot be killed, the destroyer can be used as a strategic tool to add a bit of chaos into a fight. It has 4 different abilities. The first is a 4 way charged attack that does a significant burst of damage before rotating 45 degrees and repeating. The second is a cone attack with a very long wind up that will petrify anyone in its path. Petrified players cannot move or act, and cannot be damaged. For the third, it leaps into the air and drops down on top of a nearby player, dealing damage in a large AoE. The fourth ability is a healing ability similar to Dahla\'s petal dance amulet. You can stand in the destroyer\'s heal for a quick burst of healing in the middle of a fight. If the destroyer catches sight of you, it will chase you until you until it either changes targets to another player, or loses interest.',
    counter: 'There is no counter for the destroyer. It can\'t be stopped and should be avoided if possible.',
  },
];
