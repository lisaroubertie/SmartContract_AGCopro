
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

interface ICoproprieteToken is IERC20 {
    function whitelist(address account) external view returns (bool);

    function hasRole(bytes32 role, address account)
        external view returns (bool);
}

contract AssembleeGenerale is AccessControl, ReentrancyGuard {

    using SafeERC20 for IERC20;

    bytes32 public constant SYNDIC_ROLE =
        keccak256("SYNDIC_ROLE");

    bytes32 public constant COPROPRIETAIRE_ROLE =
        keccak256("COPROPRIETAIRE_ROLE");

    enum Choix {
        Pour,
        Contre,
        Abstention
    }

    struct Resolution {
        string sujet;
        uint256 pour;
        uint256 contre;
        uint256 abstention;
        bool cloturee;
        bool approuvee;
    }

    IERC20 public token;
    ICoproprieteToken public coproToken;

    uint256 public nombreResolutions;

    mapping(uint256 => Resolution) public resolutions;

    mapping(uint256 => mapping(address => bool))
        public aVote;

    mapping(uint256 => mapping(address => uint256))
        public depots;

    event ResolutionCreee(uint256 indexed id, string sujet);

    event VoteEnregistre(
        uint256 indexed id,
        address indexed coproprietaire,
        Choix choix,
        uint256 tantiemes
    );

    event ResolutionCloturee(
        uint256 indexed id,
        bool approuvee,
        uint256 pour,
        uint256 contre,
        uint256 abstention
    );

    event JetonsRestitues(
        uint256 indexed id,
        address indexed coproprietaire,
        uint256 montant
    );

    constructor(address adresseToken) {
        require(adresseToken != address(0), "Invalid token");

        token = IERC20(adresseToken);
        coproToken = ICoproprieteToken(adresseToken);

        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(SYNDIC_ROLE, msg.sender);
    }

    // Le syndic crée une résolution
    function creerResolution(string memory sujet)
        external onlyRole(SYNDIC_ROLE)
    {
        require(bytes(sujet).length > 0, "Empty subject");

        nombreResolutions++;

        resolutions[nombreResolutions].sujet = sujet;

        emit ResolutionCreee(nombreResolutions, sujet);
    }

    // Un copropriétaire dépose ses jetons et vote
    function voter(uint256 id, Choix choix)
        external nonReentrant
    {
        Resolution storage resolution = resolutions[id];

        require(id > 0 && id <= nombreResolutions, "Invalid ID");
        require(!resolution.cloturee, "Vote closed");
        require(!aVote[id][msg.sender], "Already voted");

        require(
            coproToken.hasRole(COPROPRIETAIRE_ROLE, msg.sender),
            "Not a coproprietaire"
        );

        require(coproToken.whitelist(msg.sender), "Not whitelisted");

        uint256 montant = token.balanceOf(msg.sender);

        require(montant > 0, "No tokens");

        // Transfert temporaire vers le contrat
        token.safeTransferFrom(msg.sender, address(this), montant);

        aVote[id][msg.sender] = true;
        depots[id][msg.sender] = montant;

        if (choix == Choix.Pour) {
            resolution.pour += montant;
        } else if (choix == Choix.Contre) {
            resolution.contre += montant;
        } else {
            resolution.abstention += montant;
        }

        emit VoteEnregistre(id, msg.sender, choix, montant);
    }

    // Le syndic clôture la résolution
    function cloturerResolution(uint256 id)
        external onlyRole(SYNDIC_ROLE)
    {
        require(id > 0 && id <= nombreResolutions, "Invalid ID");

        Resolution storage resolution = resolutions[id];

        require(!resolution.cloturee, "Already closed");

        resolution.cloturee = true;

        // Majorité simple des votes exprimés hors abstentions
        resolution.approuvee = resolution.pour > resolution.contre;

        emit ResolutionCloturee(
            id,
            resolution.approuvee,
            resolution.pour,
            resolution.contre,
            resolution.abstention
        );
    }

    // Chaque copropriétaire récupère ses jetons après clôture
    function recupererJetons(uint256 id)
        external nonReentrant
    {
        require(id > 0 && id <= nombreResolutions, "Invalid ID");
        require(resolutions[id].cloturee, "Not closed");

        uint256 montant = depots[id][msg.sender];

        require(montant > 0, "Nothing to refund");

        // Effets avant interaction externe
        depots[id][msg.sender] = 0;

        token.safeTransfer(msg.sender, montant);

        emit JetonsRestitues(id, msg.sender, montant);
    }

    // Transfert du rôle de syndic
    function transfererSyndic(address nouveauSyndic)
        external onlyRole(DEFAULT_ADMIN_ROLE)
    {
        require(nouveauSyndic != address(0), "Invalid address");

        _grantRole(SYNDIC_ROLE, nouveauSyndic);
        _revokeRole(SYNDIC_ROLE, msg.sender);
    }

    // Consulter le résultat d'une résolution
    function consulterResultat(uint256 id)
        external view
        returns (
            string memory sujet,
            uint256 pour,
            uint256 contre,
            uint256 abstention,
            bool cloturee,
            bool approuvee
        )
    {
        Resolution storage r = resolutions[id];

        return (
            r.sujet,
            r.pour,
            r.contre,
            r.abstention,
            r.cloturee,
            r.approuvee
        );
    }
}
