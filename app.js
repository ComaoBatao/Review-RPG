import { firebaseConfig } from "./firebase-config.js";
import { createArcade } from "./arcade.js?v=6000";
import { spotifyConfig } from "./spotify-config.js";

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.17.1/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.17.1/firebase-auth.js";

import {
  getFirestore,
  collection,
  doc,
  setDoc,
  updateDoc,
  addDoc,
  writeBatch,
  onSnapshot,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.17.1/firebase-firestore.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const state = {
  user: null,
  profile: null,
  campaigns: [],
  episodes: [],
  ratings: [],
  players: [],
  characters: [],
  news: [],
  lofiPlaylists: [],
  loreBooks: [],
  loreChapters: [],
  lorePronunciations: [],
  loreProgress: {},
  awardYears: [],
  awardCategories: [],
  awardNominees: [],
  awardVotes: [],
  awardsDataUnsubscribes: [],
  awardVotesUnsubscribe: null,
  selectedAwardsYearId: null,
  users: [],
  selectedCampaignId: null,
  selectedRatingMapCampaignId: null,
  selectedCinemaCampaignId: null,
  selectedCinemaEpisodeId: null,
  liveChatVisible: true,
  liveTheaterMode: false,
  cinemaRecapSkipSession: false,
  pendingCinemaEpisodeId: null,
  pendingCinemaRecapEpisodeId: null,
  selectedPlayerId: null,
  selectedLofiPlaylistId: null,
  selectedLoreBookId: null,
  loreReaderActive: false,
  loreBookOpened: false,
  lorePageIndex: 0,
  lorePages: [],
  loreFontScale: 1,
  loreTheme: "paper",
  loreTurning: false,
  loreListening: false,
  loreSpeechPaused: false,
  loreSpeechRate: 1,
  loreSpeechPointer: null,
  loreSpeechBlockIndex: -1,
  loreProgressUnsubscribe: null,
  lofiPlaying: false,
  spotifyShuffle: false,
  spotifyRepeat: "off",
  spotifyVolume: 0.65,
  spotifyPreviousVolume: 0.65,
  spotifyPlayer: null,
  spotifyDeviceId: "",
  spotifySdkReady: false,
  spotifyAccount: null,
  spotifyCurrentState: null,
  spotifyConnected: false,
  currentView: "archive",
  search: "",
  showAllUsers: false,
  adminSection: "overview",
  adminPeopleSubtab: "players",
  adminAwardsSubtab: "manage",
  adminAwardsYearId: null,
  adminAwardsCategoryId: null,
  adminLoreSubtab: "books",
  adminEpisodeFilter: "all",
  adminEpisodeCampaignId: "",
  adminEpisodeSearch: "",
  profileUnsubscribe: null,
  usersUnsubscribe: null,
  shareRatingId: new URLSearchParams(location.search).get("share") || null,
  shareHandled: false,
  activeShareContext: null,
  activeShareBlob: null
};

const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];

const els = {
  authBtn: $("#authBtn"),
  adminBtn: $("#adminBtn"),
  mobileMenuBtn: $("#mobileMenuBtn"),
  mobileNav: $("#mobileNav"),
  mobileNavCloseBtn: $("#mobileNavCloseBtn"),
  mobileSessionLabel: $("#mobileSessionLabel"),
  mobileAuthBtn: $("#mobileAuthBtn"),
  mobileAuthLabel: $("#mobileAuthLabel"),
  mobileAdminBtn: $("#mobileAdminBtn"),
  rankingsBtn: $("#rankingsBtn"),
  twitchBtn: $("#twitchBtn"),
  twitchPlayer: $("#twitchPlayer"),
  twitchChat: $("#twitchChat"),
  liveLayout: $("#liveLayout"),
  liveChatFrame: $("#liveChatFrame"),
  liveChatToggleBtn: $("#liveChatToggleBtn"),
  liveChatCloseBtn: $("#liveChatCloseBtn"),
  liveTheaterBtn: $("#liveTheaterBtn"),
  arcadeBtn: $("#arcadeBtn"),
  cinemaBtn: $("#cinemaBtn"),
  awardsBtn: $("#awardsBtn"),
  loreBtn: $("#loreBtn"),
  lofiBtn: $("#lofiBtn"),
  lofiNavBars: $("#lofiNavBars"),
  newsBtn: $("#newsBtn"),
  newsNavDot: $("#newsNavDot"),
  playersBtn: $("#playersBtn"),
  homeLink: $("#homeLink"),
  sessionBadge: $("#sessionBadge"),

  arcadeView: $("#arcadeView"),
  arcadeManagePanel: $("#arcadeManagePanel"),
  archiveShell: $("#archiveShell"),
  cinemaView: $("#cinemaView"),
  awardsView: $("#awardsView"),
  loreView: $("#loreView"),
  lofiView: $("#lofiView"),
  newsView: $("#newsView"),
  playersView: $("#playersView"),
  rankingsView: $("#rankingsView"),
  liveView: $("#liveView"),

  cinemaCampaignSelect: $("#cinemaCampaignSelect"),
  cinemaEpisodeSelect: $("#cinemaEpisodeSelect"),
  cinemaPlayBtn: $("#cinemaPlayBtn"),
  cinemaPlaylistsSection: $("#cinemaPlaylistsSection"),
  cinemaPlaylists: $("#cinemaPlaylists"),
  cinemaEmpty: $("#cinemaEmpty"),
  cinemaScreening: $("#cinemaScreening"),
  cinemaPlayer: $("#cinemaPlayer"),
  cinemaEpisodeCode: $("#cinemaEpisodeCode"),
  cinemaEpisodeTitle: $("#cinemaEpisodeTitle"),
  cinemaYoutubeLink: $("#cinemaYoutubeLink"),
  cinemaPrevBtn: $("#cinemaPrevBtn"),
  cinemaNextBtn: $("#cinemaNextBtn"),
  cinemaPositionText: $("#cinemaPositionText"),

  cinemaRecapModal: $("#cinemaRecapModal"),
  cinemaRecapPrompt: $("#cinemaRecapPrompt"),
  cinemaRecapReader: $("#cinemaRecapReader"),
  cinemaRecapSourceCode: $("#cinemaRecapSourceCode"),
  cinemaRecapSourceTitle: $("#cinemaRecapSourceTitle"),
  cinemaRecapTargetTitle: $("#cinemaRecapTargetTitle"),
  cinemaRecapSkipSession: $("#cinemaRecapSkipSession"),
  cinemaRecapReadBtn: $("#cinemaRecapReadBtn"),
  cinemaRecapSkipBtn: $("#cinemaRecapSkipBtn"),
  cinemaRecapReaderCampaign: $("#cinemaRecapReaderCampaign"),
  cinemaRecapReaderCode: $("#cinemaRecapReaderCode"),
  cinemaRecapReaderTitle: $("#cinemaRecapReaderTitle"),
  cinemaRecapText: $("#cinemaRecapText"),
  cinemaRecapNextEpisode: $("#cinemaRecapNextEpisode"),
  cinemaRecapStartBtn: $("#cinemaRecapStartBtn"),

  awardsEmpty: $("#awardsEmpty"),
  awardsExperience: $("#awardsExperience"),
  awardsYearNav: $("#awardsYearNav"),
  awardsYearState: $("#awardsYearState"),
  awardsYearTitle: $("#awardsYearTitle"),
  awardsYearDate: $("#awardsYearDate"),
  awardsCategoryCount: $("#awardsCategoryCount"),
  awardsNomineeCount: $("#awardsNomineeCount"),
  awardsCopyEditionBtn: $("#awardsCopyEditionBtn"),
  awardsStatusNotice: $("#awardsStatusNotice"),
  awardsCategoryGrid: $("#awardsCategoryGrid"),

  awardsManagePanel: $("#awardsManagePanel"),
  awardYearForm: $("#awardYearForm"),
  awardYearEditId: $("#awardYearEditId"),
  awardYearFormTitle: $("#awardYearFormTitle"),
  awardYearInput: $("#awardYearInput"),
  awardYearStatus: $("#awardYearStatus"),
  awardYearDateInput: $("#awardYearDateInput"),
  awardYearSaveBtn: $("#awardYearSaveBtn"),
  awardYearCancelBtn: $("#awardYearCancelBtn"),
  awardYearMessage: $("#awardYearMessage"),

  awardCategoryForm: $("#awardCategoryForm"),
  awardCategoryEditId: $("#awardCategoryEditId"),
  awardCategoryFormTitle: $("#awardCategoryFormTitle"),
  awardCategoryYearSelect: $("#awardCategoryYearSelect"),
  awardCategoryNameInput: $("#awardCategoryNameInput"),
  awardCategoryOrderInput: $("#awardCategoryOrderInput"),
  awardCategoryVoteMode: $("#awardCategoryVoteMode"),
  awardCategorySaveBtn: $("#awardCategorySaveBtn"),
  awardCategoryCancelBtn: $("#awardCategoryCancelBtn"),
  awardCategoryMessage: $("#awardCategoryMessage"),

  awardNomineeForm: $("#awardNomineeForm"),
  awardNomineeEditId: $("#awardNomineeEditId"),
  awardNomineeFormTitle: $("#awardNomineeFormTitle"),
  awardNomineeCategorySelect: $("#awardNomineeCategorySelect"),
  awardNomineeNameInput: $("#awardNomineeNameInput"),
  awardNomineeSubtitleInput: $("#awardNomineeSubtitleInput"),
  awardNomineeImageInput: $("#awardNomineeImageInput"),
  awardNomineeOrderInput: $("#awardNomineeOrderInput"),
  awardNomineeManualVotesField: $("#awardNomineeManualVotesField"),
  awardNomineeManualVotesInput: $("#awardNomineeManualVotesInput"),
  awardNomineeSaveBtn: $("#awardNomineeSaveBtn"),
  awardNomineeCancelBtn: $("#awardNomineeCancelBtn"),
  awardNomineeMessage: $("#awardNomineeMessage"),
  awardsManageList: $("#awardsManageList"),
  awardsNewYearBtn: $("#awardsNewYearBtn"),
  awardsEditorEmpty: $("#awardsEditorEmpty"),
  awardsEditorContent: $("#awardsEditorContent"),
  awardsEditorYearState: $("#awardsEditorYearState"),
  awardsEditorYearTitle: $("#awardsEditorYearTitle"),
  awardsEditorYearDate: $("#awardsEditorYearDate"),
  awardsEditorCopyNomineesBtn: $("#awardsEditorCopyNomineesBtn"),
  awardsEditorCopyResultsBtn: $("#awardsEditorCopyResultsBtn"),
  awardsEditorEditYearBtn: $("#awardsEditorEditYearBtn"),
  awardsEditorDeleteYearBtn: $("#awardsEditorDeleteYearBtn"),
  awardsEditorCategoryCount: $("#awardsEditorCategoryCount"),
  awardsEditorNomineeCount: $("#awardsEditorNomineeCount"),
  awardsEditorVoteCount: $("#awardsEditorVoteCount"),
  awardsEditorWinnerCount: $("#awardsEditorWinnerCount"),
  awardsNewCategoryBtn: $("#awardsNewCategoryBtn"),
  awardsEditorCategoryList: $("#awardsEditorCategoryList"),
  awardsEditorCategoryEmpty: $("#awardsEditorCategoryEmpty"),
  awardsEditorCategoryDetail: $("#awardsEditorCategoryDetail"),
  awardsEditorCategoryTitle: $("#awardsEditorCategoryTitle"),
  awardsEditorCategoryMeta: $("#awardsEditorCategoryMeta"),
  awardsEditorEditCategoryBtn: $("#awardsEditorEditCategoryBtn"),
  awardsEditorDeleteCategoryBtn: $("#awardsEditorDeleteCategoryBtn"),
  awardsEditorWinnerArea: $("#awardsEditorWinnerArea"),
  awardsNewNomineeBtn: $("#awardsNewNomineeBtn"),
  awardsEditorNomineeList: $("#awardsEditorNomineeList"),
  awardsEditorOverlay: $("#awardsEditorOverlay"),
  awardsEditorOverlayTitle: $("#awardsEditorOverlayTitle"),
  awardsEditorOverlayClose: $("#awardsEditorOverlayClose"),

  loreLibraryPanel: $("#loreLibraryPanel"),
  loreContinueCard: $("#loreContinueCard"),
  loreContinueTitle: $("#loreContinueTitle"),
  loreContinueLocation: $("#loreContinueLocation"),
  loreContinuePercent: $("#loreContinuePercent"),
  loreContinueBar: $("#loreContinueBar"),
  loreLibraryMeta: $("#loreLibraryMeta"),
  loreBookGrid: $("#loreBookGrid"),
  loreReaderPanel: $("#loreReaderPanel"),
  loreBackLibraryBtn: $("#loreBackLibraryBtn"),
  loreReaderCode: $("#loreReaderCode"),
  loreReaderTitle: $("#loreReaderTitle"),
  loreReaderProgressText: $("#loreReaderProgressText"),
  loreReaderProgressBar: $("#loreReaderProgressBar"),
  loreCoverScreen: $("#loreCoverScreen"),
  loreCoverBook: $("#loreCoverBook"),
  loreCoverArtwork: $("#loreCoverArtwork"),
  loreCoverStatus: $("#loreCoverStatus"),
  loreCoverTitle: $("#loreCoverTitle"),
  loreCoverSubtitle: $("#loreCoverSubtitle"),
  loreCoverSummary: $("#loreCoverSummary"),
  loreOpenBookBtn: $("#loreOpenBookBtn"),
  loreContinueBookBtn: $("#loreContinueBookBtn"),
  loreBookReader: $("#loreBookReader"),
  loreTocPanel: $("#loreTocPanel"),
  loreCloseTocBtn: $("#loreCloseTocBtn"),
  loreTocList: $("#loreTocList"),
  loreBookStage: $("#loreBookStage"),
  loreBookShell: $("#loreBookShell"),
  lorePageLeft: $("#lorePageLeft"),
  lorePageRight: $("#lorePageRight"),
  loreTurnPage: $("#loreTurnPage"),
  loreBookmarkRibbon: $("#loreBookmarkRibbon"),
  lorePrevPageBtn: $("#lorePrevPageBtn"),
  loreNextPageBtn: $("#loreNextPageBtn"),
  loreTocBtn: $("#loreTocBtn"),
  loreBookmarkBtn: $("#loreBookmarkBtn"),
  loreListenBtn: $("#loreListenBtn"),
  loreFontDownBtn: $("#loreFontDownBtn"),
  loreFontResetBtn: $("#loreFontResetBtn"),
  loreFontUpBtn: $("#loreFontUpBtn"),
  loreListenBar: $("#loreListenBar"),
  loreListenChapter: $("#loreListenChapter"),
  loreListenPrevBtn: $("#loreListenPrevBtn"),
  loreListenPlayBtn: $("#loreListenPlayBtn"),
  loreListenNextBtn: $("#loreListenNextBtn"),
  loreStopListenBtn: $("#loreStopListenBtn"),
  loreSyncNote: $("#loreSyncNote"),

  loreManagePanel: $("#loreManagePanel"),
  loreBookForm: $("#loreBookForm"),
  loreBookEditId: $("#loreBookEditId"),
  loreBookFormTitle: $("#loreBookFormTitle"),
  loreBookCampaignSelect: $("#loreBookCampaignSelect"),
  loreBookTitleInput: $("#loreBookTitleInput"),
  loreBookSubtitleInput: $("#loreBookSubtitleInput"),
  loreBookCoverInput: $("#loreBookCoverInput"),
  loreBookSummaryInput: $("#loreBookSummaryInput"),
  loreBookStatusSelect: $("#loreBookStatusSelect"),
  loreBookVisibleInput: $("#loreBookVisibleInput"),
  loreBookSaveBtn: $("#loreBookSaveBtn"),
  loreBookCancelBtn: $("#loreBookCancelBtn"),
  loreBookMessage: $("#loreBookMessage"),
  loreBookManageList: $("#loreBookManageList"),
  loreChapterForm: $("#loreChapterForm"),
  loreChapterEditId: $("#loreChapterEditId"),
  loreChapterFormTitle: $("#loreChapterFormTitle"),
  loreChapterBookSelect: $("#loreChapterBookSelect"),
  loreChapterOrderInput: $("#loreChapterOrderInput"),
  loreChapterTitleInput: $("#loreChapterTitleInput"),
  loreChapterSubtitleInput: $("#loreChapterSubtitleInput"),
  loreChapterContentInput: $("#loreChapterContentInput"),
  loreChapterSaveBtn: $("#loreChapterSaveBtn"),
  loreChapterCancelBtn: $("#loreChapterCancelBtn"),
  loreChapterMessage: $("#loreChapterMessage"),
  loreChapterManageList: $("#loreChapterManageList"),
  lorePronunciationForm: $("#lorePronunciationForm"),
  lorePronunciationEditId: $("#lorePronunciationEditId"),
  lorePronunciationBookSelect: $("#lorePronunciationBookSelect"),
  lorePronunciationWrittenInput: $("#lorePronunciationWrittenInput"),
  lorePronunciationSpokenInput: $("#lorePronunciationSpokenInput"),
  lorePronunciationSaveBtn: $("#lorePronunciationSaveBtn"),
  lorePronunciationCancelBtn: $("#lorePronunciationCancelBtn"),
  lorePronunciationMessage: $("#lorePronunciationMessage"),
  lorePronunciationList: $("#lorePronunciationList"),

  lofiBackdrop: $("#lofiBackdrop"),
  lofiEmpty: $("#lofiEmpty"),
  lofiExperience: $("#lofiExperience"),
  lofiStationList: $("#lofiStationList"),
  lofiCover: $("#lofiCover"),
  lofiModeLabel: $("#lofiModeLabel"),
  lofiCampaignCode: $("#lofiCampaignCode"),
  lofiStationName: $("#lofiStationName"),
  lofiStationDescription: $("#lofiStationDescription"),
  lofiCampaignName: $("#lofiCampaignName"),
  lofiPrevBtn: $("#lofiPrevBtn"),
  lofiPlayBtn: $("#lofiPlayBtn"),
  lofiPlayIcon: $("#lofiPlayIcon"),
  lofiNextBtn: $("#lofiNextBtn"),
  lofiRandomBtn: $("#lofiRandomBtn"),
  lofiLoopBtn: $("#lofiLoopBtn"),
  lofiMuteBtn: $("#lofiMuteBtn"),
  lofiVolumeIcon: $("#lofiVolumeIcon"),
  lofiVolumeSlider: $("#lofiVolumeSlider"),
  lofiVolumeValue: $("#lofiVolumeValue"),
  lofiControlHint: $("#lofiControlHint"),
  lofiSpotifyLink: $("#lofiSpotifyLink"),
  lofiSpotifyStatus: $("#lofiSpotifyStatus"),
  spotifyConnectPanel: $("#spotifyConnectPanel"),
  spotifyConnectTitle: $("#spotifyConnectTitle"),
  spotifyConnectText: $("#spotifyConnectText"),
  spotifyLoginBtn: $("#spotifyLoginBtn"),
  spotifyLogoutBtn: $("#spotifyLogoutBtn"),
  spotifyAccountLabel: $("#spotifyAccountLabel"),
  lofiTrackTitle: $("#lofiTrackTitle"),
  lofiTrackArtist: $("#lofiTrackArtist"),

  lofiManagePanel: $("#lofiManagePanel"),
  lofiForm: $("#lofiForm"),
  lofiEditId: $("#lofiEditId"),
  lofiFormTitle: $("#lofiFormTitle"),
  lofiCampaignSelect: $("#lofiCampaignSelect"),
  lofiNameInput: $("#lofiNameInput"),
  lofiSpotifyUrlInput: $("#lofiSpotifyUrlInput"),
  lofiCoverUrlInput: $("#lofiCoverUrlInput"),
  lofiBackgroundUrlInput: $("#lofiBackgroundUrlInput"),
  lofiDescriptionInput: $("#lofiDescriptionInput"),
  lofiSaveBtn: $("#lofiSaveBtn"),
  lofiCancelEditBtn: $("#lofiCancelEditBtn"),
  lofiFormMessage: $("#lofiFormMessage"),
  lofiManageList: $("#lofiManageList"),

  latestNewsSection: $("#latestNewsSection"),
  latestNewsCard: $("#latestNewsCard"),
  latestNewsDate: $("#latestNewsDate"),
  latestNewsCategory: $("#latestNewsCategory"),
  latestNewsTitle: $("#latestNewsTitle"),
  latestNewsExcerpt: $("#latestNewsExcerpt"),

  newsFeedMeta: $("#newsFeedMeta"),
  newsFeatured: $("#newsFeatured"),
  newsFeed: $("#newsFeed"),

  newsManagePanel: $("#newsManagePanel"),
  newsForm: $("#newsForm"),
  newsEditId: $("#newsEditId"),
  newsFormTitle: $("#newsFormTitle"),
  newsCategory: $("#newsCategory"),
  newsCampaign: $("#newsCampaign"),
  newsTitleInput: $("#newsTitleInput"),
  newsImageUrl: $("#newsImageUrl"),
  newsBodyInput: $("#newsBodyInput"),
  newsLinkUrl: $("#newsLinkUrl"),
  newsFeaturedInput: $("#newsFeaturedInput"),
  newsSaveBtn: $("#newsSaveBtn"),
  newsCancelEditBtn: $("#newsCancelEditBtn"),
  newsFormMessage: $("#newsFormMessage"),
  newsManageList: $("#newsManageList"),

  newsModal: $("#newsModal"),
  newsModalImage: $("#newsModalImage"),
  newsModalCategory: $("#newsModalCategory"),
  newsModalDate: $("#newsModalDate"),
  newsModalCampaign: $("#newsModalCampaign"),
  newsModalTitle: $("#newsModalTitle"),
  newsModalText: $("#newsModalText"),
  newsModalLink: $("#newsModalLink"),

  playersDirectoryPanel: $("#playersDirectoryPanel"),
  playersDirectoryMeta: $("#playersDirectoryMeta"),
  playersGrid: $("#playersGrid"),
  playerProfilePanel: $("#playerProfilePanel"),
  playersBackBtn: $("#playersBackBtn"),
  playerProfileHero: $("#playerProfileHero"),
  playerProfileAvatar: $("#playerProfileAvatar"),
  playerProfileCode: $("#playerProfileCode"),
  playerProfileName: $("#playerProfileName"),
  playerProfileBio: $("#playerProfileBio"),
  playerProfileStats: $("#playerProfileStats"),
  playerCharactersGrid: $("#playerCharactersGrid"),
  playerCampaignsList: $("#playerCampaignsList"),
  playerEpisodesList: $("#playerEpisodesList"),
  bestEpisodesRanking: $("#bestEpisodesRanking"),
  legendaryRanking: $("#legendaryRanking"),
  mostRatedRanking: $("#mostRatedRanking"),
  ratingMapCampaignSelect: $("#ratingMapCampaignSelect"),
  ratingMapSummary: $("#ratingMapSummary"),
  ratingMapGrid: $("#ratingMapGrid"),
  longestCampaignsRanking: $("#longestCampaignsRanking"),
  longestPlayersRanking: $("#longestPlayersRanking"),
  longestEpisodesRanking: $("#longestEpisodesRanking"),
  longestCharactersRanking: $("#longestCharactersRanking"),
  campaignNav: $("#campaignNav"),
  episodeGrid: $("#episodeGrid"),
  archiveTitle: $("#archiveTitle"),
  archiveCode: $("#archiveCode"),
  archiveDescription: $("#archiveDescription"),
  archiveMeta: $("#archiveMeta"),
  searchInput: $("#searchInput"),

  authModal: $("#authModal"),
  adminModal: $("#adminModal"),
  adminOverviewPanel: $("#adminOverviewPanel"),
  adminSectionEyebrow: $("#adminSectionEyebrow"),
  adminSectionTitle: $("#adminSectionTitle"),
  adminSectionDescription: $("#adminSectionDescription"),
  adminStatCampaigns: $("#adminStatCampaigns"),
  adminStatCampaignsMeta: $("#adminStatCampaignsMeta"),
  adminStatEpisodes: $("#adminStatEpisodes"),
  adminStatHours: $("#adminStatHours"),
  adminStatPlayers: $("#adminStatPlayers"),
  adminStatCharacters: $("#adminStatCharacters"),
  adminStatLoreBooks: $("#adminStatLoreBooks"),
  adminStatLoreChapters: $("#adminStatLoreChapters"),
  adminStatAwards: $("#adminStatAwards"),
  adminStatPending: $("#adminStatPending"),
  adminAttentionList: $("#adminAttentionList"),
  adminContentSummary: $("#adminContentSummary"),
  episodeManagePanel: $("#episodeManagePanel"),
  adminEpisodeCampaignFilter: $("#adminEpisodeCampaignFilter"),
  adminEpisodeSearch: $("#adminEpisodeSearch"),
  adminEpisodeManageList: $("#adminEpisodeManageList"),
  adminNewEpisodeBtn: $("#adminNewEpisodeBtn"),
  adminCancelEpisodeCreate: $("#adminCancelEpisodeCreate"),
  adminNewCampaignBtn: $("#adminNewCampaignBtn"),
  adminCancelCampaignCreate: $("#adminCancelCampaignCreate"),
  playerAdminCard: $("#playerAdminCard"),
  characterAdminCard: $("#characterAdminCard"),
  editEpisodeModal: $("#editEpisodeModal"),
  shareReviewModal: $("#shareReviewModal"),
  shareStoryPreview: $("#shareStoryPreview"),
  shareQrCode: $("#shareQrCode"),
  shareReviewIntro: $("#shareReviewIntro"),
  shareReviewCode: $("#shareReviewCode"),
  shareNativeBtn: $("#shareNativeBtn"),
  shareDownloadBtn: $("#shareDownloadBtn"),
  shareReviewStatus: $("#shareReviewStatus"),

  loginForm: $("#loginForm"),
  loginMessage: $("#loginMessage"),
  emailInput: $("#emailInput"),
  passwordInput: $("#passwordInput"),

  registerForm: $("#registerForm"),
  registerMessage: $("#registerMessage"),
  registerName: $("#registerName"),
  registerEmail: $("#registerEmail"),
  registerPassword: $("#registerPassword"),
  registerPassword2: $("#registerPassword2"),

  episodeForm: $("#episodeForm"),
  episodeCampaign: $("#episodeCampaign"),
  episodeMessage: $("#episodeMessage"),
  episodeImageUrl: $("#episodeImageUrl"),
  episodeYoutubeUrl: $("#episodeYoutubeUrl"),
  episodeRecap: $("#episodeRecap"),
  episodeParticipantsEditor: $("#episodeParticipantsEditor"),

  campaignForm: $("#campaignForm"),
  campaignMessage: $("#campaignMessage"),
  campaignCoverUrl: $("#campaignCoverUrl"),
  campaignVisible: $("#campaignVisible"),

  archiveManagePanel: $("#archiveManagePanel"),
  archiveManageList: $("#archiveManageList"),

  accessPanel: $("#accessPanel"),
  accessList: $("#accessList"),
  pendingCount: $("#pendingCount"),
  showAllUsersBtn: $("#showAllUsersBtn"),

  editEpisodeForm: $("#editEpisodeForm"),
  editEpisodeId: $("#editEpisodeId"),
  editEpisodeCampaign: $("#editEpisodeCampaign"),
  editEpisodeNumber: $("#editEpisodeNumber"),
  editEpisodeDate: $("#editEpisodeDate"),
  editEpisodeName: $("#editEpisodeName"),
  editEpisodeDuration: $("#editEpisodeDuration"),
  editEpisodeStatus: $("#editEpisodeStatus"),
  editEpisodeSynopsis: $("#editEpisodeSynopsis"),
  editEpisodeRecap: $("#editEpisodeRecap"),
  editEpisodeImageUrl: $("#editEpisodeImageUrl"),
  editEpisodeYoutubeUrl: $("#editEpisodeYoutubeUrl"),
  editEpisodeParticipantsEditor: $("#editEpisodeParticipantsEditor"),
  editEpisodeMessage: $("#editEpisodeMessage"),

  peopleManagePanel: $("#peopleManagePanel"),
  playerForm: $("#playerForm"),
  playerEditId: $("#playerEditId"),
  playerFormTitle: $("#playerFormTitle"),
  playerNameInput: $("#playerNameInput"),
  playerAvatarInput: $("#playerAvatarInput"),
  playerBannerInput: $("#playerBannerInput"),
  playerBioInput: $("#playerBioInput"),
  playerSaveBtn: $("#playerSaveBtn"),
  playerCancelEditBtn: $("#playerCancelEditBtn"),
  playerFormMessage: $("#playerFormMessage"),
  playerManageList: $("#playerManageList"),

  characterForm: $("#characterForm"),
  characterEditId: $("#characterEditId"),
  characterFormTitle: $("#characterFormTitle"),
  characterNameInput: $("#characterNameInput"),
  characterPlayerSelect: $("#characterPlayerSelect"),
  characterCampaignSelect: $("#characterCampaignSelect"),
  characterImageInput: $("#characterImageInput"),
  characterDescriptionInput: $("#characterDescriptionInput"),
  characterSaveBtn: $("#characterSaveBtn"),
  characterCancelEditBtn: $("#characterCancelEditBtn"),
  characterFormMessage: $("#characterFormMessage"),
  characterManageList: $("#characterManageList"),

  characterModal: $("#characterModal"),
  characterModalHero: $("#characterModalHero"),
  characterModalPortrait: $("#characterModalPortrait"),
  characterModalCode: $("#characterModalCode"),
  characterModalName: $("#characterModalName"),
  characterModalDescription: $("#characterModalDescription"),
  characterModalMeta: $("#characterModalMeta"),
  characterModalEpisodes: $("#characterModalEpisodes"),

  toast: $("#toast"),
  template: $("#episodeTemplate")
};

function configured() {
  return Boolean(
    firebaseConfig?.apiKey &&
    firebaseConfig.apiKey !== "COLOCA_AQUI" &&
    firebaseConfig?.projectId &&
    firebaseConfig.projectId !== "COLOCA_AQUI"
  );
}

function safeText(value, fallback = "—") {
  const text = String(value ?? "").trim();
  return text || fallback;
}

function normalizeCode(code) {
  return String(code || "")
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "")
    .slice(0, 8);
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("pt-PT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }).format(date);
}

function showToast(message) {
  if (!els.toast) return;

  els.toast.textContent = message;
  els.toast.classList.remove("hidden");

  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    els.toast.classList.add("hidden");
  }, 3400);
}

function openModal(element) {
  element?.classList.remove("hidden");
}

function closeModal(element) {
  element?.classList.add("hidden");
}

function isAdmin() {
  return state.profile?.role === "admin";
}

function isApprovedReviewer() {
  return (
    state.profile?.role === "reviewer" &&
    state.profile?.status === "approved"
  );
}

function isApproved() {
  return isAdmin() || isApprovedReviewer();
}

function canRate() {
  return Boolean(state.user && isApproved());
}

function safeHttpUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";

  try {
    const url = new URL(raw);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

function timestampToMs(value) {
  if (!value) return 0;

  if (typeof value.toMillis === "function") {
    return value.toMillis();
  }

  if (typeof value.seconds === "number") {
    return value.seconds * 1000;
  }

  const parsed = new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : 0;
}

function isNewEpisode(episode) {
  const created = timestampToMs(episode?.createdAt);
  if (!created) return false;

  const age = Date.now() - created;
  return age >= 0 && age < 2 * 60 * 60 * 1000;
}

function campaignHasNewEpisode(campaignId) {
  return state.episodes.some(
    episode =>
      episode.campaignId === campaignId &&
      isNewEpisode(episode)
  );
}


const TWITCH_CHANNEL = "saympzinho_";

function twitchParentDomain() {
  const hostname = String(window.location.hostname || "").trim();

  // Em GitHub Pages isto devolve comaobatao.github.io.
  // Em desenvolvimento servido por localhost, Twitch recebe localhost.
  // Em file:// não existe parent válido; usamos o domínio oficial publicado.
  return hostname || "comaobatao.github.io";
}

function configureTwitchEmbeds({ force = false } = {}) {
  if (!els.twitchPlayer || !els.twitchChat) return;

  const parent = twitchParentDomain();

  const playerUrl =
    `https://player.twitch.tv/?channel=${encodeURIComponent(TWITCH_CHANNEL)}` +
    `&parent=${encodeURIComponent(parent)}` +
    `&autoplay=false`;

  const chatUrl =
    `https://www.twitch.tv/embed/${encodeURIComponent(TWITCH_CHANNEL)}/chat` +
    `?parent=${encodeURIComponent(parent)}` +
    `&darkpopout`;

  if (force || els.twitchPlayer.dataset.embedUrl !== playerUrl) {
    els.twitchPlayer.dataset.embedUrl = playerUrl;
    els.twitchPlayer.src = playerUrl;
  }

  if (force || els.twitchChat.dataset.embedUrl !== chatUrl) {
    els.twitchChat.dataset.embedUrl = chatUrl;
    els.twitchChat.src = chatUrl;
  }
}


function renderLiveControls() {
  if (!els.liveLayout) return;

  els.liveLayout.classList.toggle(
    "chat-hidden",
    !state.liveChatVisible
  );

  els.liveChatFrame?.classList.toggle(
    "hidden",
    !state.liveChatVisible
  );

  if (els.liveChatToggleBtn) {
    els.liveChatToggleBtn.textContent =
      state.liveChatVisible
        ? "OCULTAR CHAT"
        : "MOSTRAR CHAT";

    els.liveChatToggleBtn.setAttribute(
      "aria-expanded",
      String(state.liveChatVisible)
    );
  }

  if (els.liveTheaterBtn) {
    els.liveTheaterBtn.textContent =
      state.liveTheaterMode
        ? "SAIR DO MODO CINEMA"
        : "MODO CINEMA";

    els.liveTheaterBtn.setAttribute(
      "aria-pressed",
      String(state.liveTheaterMode)
    );
  }

  document.body.classList.toggle(
    "live-theater-mode",
    state.liveTheaterMode
  );
}

function setLiveChatVisible(visible) {
  state.liveChatVisible = Boolean(visible);
  renderLiveControls();
}

function toggleLiveChat() {
  setLiveChatVisible(!state.liveChatVisible);
}

function setLiveTheaterMode(enabled) {
  state.liveTheaterMode = Boolean(enabled);
  renderLiveControls();

  if (state.liveTheaterMode) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

function toggleLiveTheaterMode() {
  setLiveTheaterMode(!state.liveTheaterMode);
}

function exitLivePresentationModes() {
  state.liveTheaterMode = false;
  document.body.classList.remove("live-theater-mode");
}


function syncMobileNavigation() {
  if (!els.mobileNav) return;

  if (els.mobileSessionLabel) {
    els.mobileSessionLabel.textContent =
      els.sessionBadge?.textContent ||
      "ACESSO PÚBLICO";
  }

  if (els.mobileAuthLabel) {
    els.mobileAuthLabel.textContent =
      els.authBtn?.textContent ||
      "IDENTIFICAR-SE";
  }

  if (els.mobileAdminBtn) {
    els.mobileAdminBtn.classList.toggle(
      "hidden",
      !isAdmin()
    );
  }

  document
    .querySelectorAll("[data-mobile-view]")
    .forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.mobileView === state.currentView
      );
    });
}

function openMobileNavigation() {
  if (!els.mobileNav) return;

  syncMobileNavigation();

  els.mobileNav.classList.remove("hidden");
  els.mobileNav.setAttribute("aria-hidden", "false");
  els.mobileMenuBtn?.setAttribute(
    "aria-expanded",
    "true"
  );

  document.body.classList.add("mobile-nav-open");
}

function closeMobileNavigation() {
  if (!els.mobileNav) return;

  els.mobileNav.classList.add("hidden");
  els.mobileNav.setAttribute("aria-hidden", "true");
  els.mobileMenuBtn?.setAttribute(
    "aria-expanded",
    "false"
  );

  document.body.classList.remove("mobile-nav-open");
}

function toggleMobileNavigation() {
  if (!els.mobileNav) return;

  if (els.mobileNav.classList.contains("hidden")) {
    openMobileNavigation();
  } else {
    closeMobileNavigation();
  }
}

function switchView(view) {
  state.currentView = view;
  closeMobileNavigation();
  syncMobileNavigation();

  els.arcadeView.classList.toggle("hidden", view !== "arcade");
  els.arcadeBtn.classList.toggle("active-nav", view === "arcade");
  document.body.classList.toggle("arcade-mode", view === "arcade");
  arcade.setVisible(view === "arcade");
  els.archiveShell.classList.toggle("hidden", view !== "archive");
  els.cinemaView.classList.toggle("hidden", view !== "cinema");
  els.awardsView.classList.toggle("hidden", view !== "awards");
  els.loreView.classList.toggle("hidden", view !== "lore");
  els.lofiView.classList.toggle("hidden", view !== "lofi");
  els.newsView.classList.toggle("hidden", view !== "news");
  els.playersView.classList.toggle("hidden", view !== "players");
  els.rankingsView.classList.toggle("hidden", view !== "rankings");
  els.liveView.classList.toggle("hidden", view !== "live");

  els.rankingsBtn.classList.toggle("active-nav", view === "rankings");
  els.awardsBtn.classList.toggle("active-nav", view === "awards");
  els.loreBtn.classList.toggle("active-nav", view === "lore");
  els.lofiBtn.classList.toggle("active-nav", view === "lofi");
  els.newsBtn.classList.toggle("active-nav", view === "news");
  els.playersBtn.classList.toggle("active-nav", view === "players");
  els.twitchBtn.classList.toggle("active-nav", view === "live");
  els.cinemaBtn.classList.toggle("active-nav", view === "cinema");

  if (view === "rankings") {
    renderRankings();
  }

  if (view === "cinema") {
    renderCinema();
  }

  if (view === "live") {
    configureTwitchEmbeds();
    renderLiveControls();
  } else {
    exitLivePresentationModes();
  }

  if (view === "awards") {
    renderAwardsView();
  }

  if (view === "lore") {
    renderLoreView();
  }

  if (view === "lofi") {
    renderLofiView();
  }

  if (view === "players") {
    renderPlayersView();
  }

  if (view === "news") {
    renderNewsView();
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}


function extractYouTubeId(value) {
  const raw = String(value || "").trim();
  if (!raw) return null;

  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      return url.pathname.split("/").filter(Boolean)[0] || null;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com"
    ) {
      if (url.pathname === "/watch") {
        return url.searchParams.get("v");
      }

      const parts = url.pathname.split("/").filter(Boolean);

      if (
        ["embed", "shorts", "live"].includes(parts[0]) &&
        parts[1]
      ) {
        return parts[1];
      }
    }
  } catch {
    return null;
  }

  return null;
}

function youtubeEmbedUrl(value, autoplay = false) {
  const id = extractYouTubeId(value);
  if (!id) return "";

  const params = new URLSearchParams({
    rel: "0",
    modestbranding: "1"
  });

  if (autoplay) {
    params.set("autoplay", "1");
  }

  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?${params.toString()}`;
}


function youtubeThumbnailUrl(value) {
  const id = extractYouTubeId(value);
  return id
    ? `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`
    : "";
}

function cinemaPlaylistCampaigns() {
  return state.campaigns
    .filter(campaign => isCampaignVisible(campaign))
    .filter(campaign =>
      state.episodes.some(
        episode => episode.campaignId === campaign.id
      )
    )
    .sort((a, b) =>
      (a.title || "").localeCompare(
        b.title || "",
        "pt"
      )
    );
}

function cinemaAllEpisodesForCampaign(campaignId) {
  return state.episodes
    .filter(
      episode =>
        episode.campaignId === campaignId
    )
    .sort(
      (a, b) =>
        Number(a.number || 0) -
        Number(b.number || 0)
    );
}

function cinemaPlaylistEpisodeLabel(episode) {
  const number = String(
    episode.number || 0
  ).padStart(2, "0");

  return `EP${number}`;
}

function openCinemaEpisodeFromPlaylist(campaign, episode) {
  const videoId = extractYouTubeId(episode.youtubeUrl);

  if (!videoId) {
    showToast(
      `${cinemaPlaylistEpisodeLabel(episode)} // REGISTO SEM EXIBIÇÃO.`
    );
    return;
  }

  state.selectedCinemaCampaignId = campaign.id;
  state.selectedCinemaEpisodeId = episode.id;

  renderCinemaCampaignOptions();
  renderCinemaEpisodeOptions();

  els.cinemaCampaignSelect.value = campaign.id;
  els.cinemaEpisodeSelect.value = episode.id;

  requestCinemaEpisodeStart(episode.id);
}

function createCinemaPlaylistEpisodeCard(campaign, episode) {
  const hasVideo = Boolean(
    extractYouTubeId(episode.youtubeUrl)
  );

  const card = document.createElement("button");
  card.type = "button";
  card.className = "cinema-playlist-card";

  if (!hasVideo) {
    card.classList.add("unavailable");
    card.setAttribute(
      "aria-label",
      `${cinemaPlaylistEpisodeLabel(episode)} sem exibição`
    );
  } else {
    card.setAttribute(
      "aria-label",
      `Reproduzir ${cinemaPlaylistEpisodeLabel(episode)} ${safeText(episode.title, "")}`
    );
  }

  const isPlaying =
    hasVideo &&
    state.selectedCinemaEpisodeId === episode.id &&
    !els.cinemaScreening.classList.contains("hidden");

  if (isPlaying) {
    card.classList.add("playing");
  }

  const visual = document.createElement("span");
  visual.className = "cinema-playlist-thumb";

  if (hasVideo) {
    const img = document.createElement("img");
    img.loading = "lazy";
    img.src = youtubeThumbnailUrl(episode.youtubeUrl);
    img.alt = "";

    const archiveFallback = safeHttpUrl(episode.imageUrl);

    img.addEventListener("error", () => {
      if (
        archiveFallback &&
        img.src !== archiveFallback
      ) {
        img.src = archiveFallback;
        return;
      }

      img.remove();

      const fallback = document.createElement("span");
      fallback.className = "cinema-playlist-question";
      fallback.textContent = "?";
      visual.prepend(fallback);
    }, { once: true });

    visual.appendChild(img);

    const play = document.createElement("span");
    play.className = "cinema-playlist-play";
    play.textContent = "▶";
    visual.appendChild(play);

    if (isPlaying) {
      const now = document.createElement("span");
      now.className = "cinema-playlist-now";
      now.textContent = "AGORA EM EXIBIÇÃO";
      visual.appendChild(now);
    }
  } else {
    const question = document.createElement("span");
    question.className = "cinema-playlist-question";
    question.textContent = "?";
    visual.appendChild(question);

    const missing = document.createElement("span");
    missing.className = "cinema-playlist-missing";
    missing.textContent = "SEM EXIBIÇÃO";
    visual.appendChild(missing);
  }

  const body = document.createElement("span");
  body.className = "cinema-playlist-card-body";

  const code = document.createElement("span");
  code.className = "cinema-playlist-episode-code";
  code.textContent =
    cinemaPlaylistEpisodeLabel(episode);

  const title = document.createElement("strong");
  title.textContent = safeText(
    episode.title,
    `Episódio ${episode.number || "?"}`
  );

  const meta = document.createElement("span");
  meta.className = "cinema-playlist-meta";

  const duration = String(episode.duration || "").trim();
  const statusText = hasVideo
    ? "DISPONÍVEL"
    : "REGISTO SEM EXIBIÇÃO";

  meta.textContent = duration
    ? `${duration} // ${statusText}`
    : statusText;

  body.append(code, title, meta);
  card.append(visual, body);

  card.addEventListener("click", () => {
    openCinemaEpisodeFromPlaylist(
      campaign,
      episode
    );
  });

  return card;
}

function renderCinemaPlaylists() {
  if (
    !els.cinemaPlaylists ||
    !els.cinemaPlaylistsSection
  ) {
    return;
  }

  const campaigns =
    cinemaPlaylistCampaigns();

  els.cinemaPlaylists.innerHTML = "";
  els.cinemaPlaylistsSection.classList.toggle(
    "hidden",
    campaigns.length === 0
  );

  if (!campaigns.length) return;

  for (const campaign of campaigns) {
    const episodes =
      cinemaAllEpisodesForCampaign(
        campaign.id
      );

    const availableCount =
      episodes.filter(
        episode =>
          Boolean(
            extractYouTubeId(
              episode.youtubeUrl
            )
          )
      ).length;

    const block =
      document.createElement("section");

    block.className =
      "cinema-playlist-block";

    const head =
      document.createElement("div");

    head.className =
      "cinema-playlist-block-head";

    const copy =
      document.createElement("div");

    const code =
      document.createElement("span");

    code.className = "eyebrow";
    code.textContent =
      safeText(
        campaign.code,
        "ARQUIVO"
      );

    const title =
      document.createElement("h3");

    title.textContent =
      safeText(
        campaign.title,
        "Sem título"
      );

    copy.append(code, title);

    const stats =
      document.createElement("div");

    stats.className =
      "cinema-playlist-stats";

    stats.innerHTML = `
      <span>
        <b>${episodes.length}</b>
        EPISÓDIO${episodes.length === 1 ? "" : "S"}
      </span>
      <i></i>
      <span>
        <b>${availableCount}</b>
        COM VÍDEO
      </span>
    `;

    head.append(copy, stats);

    const rail =
      document.createElement("div");

    rail.className =
      "cinema-playlist-rail";

    for (const episode of episodes) {
      rail.appendChild(
        createCinemaPlaylistEpisodeCard(
          campaign,
          episode
        )
      );
    }

    block.append(head, rail);
    els.cinemaPlaylists.appendChild(block);
  }
}

function cinemaCampaigns() {
  return state.campaigns
    .filter(campaign => isCampaignVisible(campaign))
    .filter(campaign =>
      state.episodes.some(
        episode =>
          episode.campaignId === campaign.id &&
          Boolean(extractYouTubeId(episode.youtubeUrl))
      )
    )
    .sort((a, b) =>
      (a.title || "").localeCompare(
        b.title || "",
        "pt"
      )
    );
}

function cinemaEpisodesForCampaign(campaignId) {
  return state.episodes
    .filter(
      episode =>
        episode.campaignId === campaignId &&
        Boolean(extractYouTubeId(episode.youtubeUrl))
    )
    .sort(
      (a, b) =>
        Number(a.number || 0) -
        Number(b.number || 0)
    );
}

function clearCinemaPlayer() {
  els.cinemaPlayer.src = "about:blank";
  els.cinemaScreening.classList.add("hidden");
}

function renderCinemaCampaignOptions() {
  const campaigns = cinemaCampaigns();
  const previous = state.selectedCinemaCampaignId;

  els.cinemaCampaignSelect.innerHTML = "";

  if (!campaigns.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Nenhum arquivo com vídeos";
    els.cinemaCampaignSelect.appendChild(option);

    state.selectedCinemaCampaignId = null;
    return [];
  }

  if (
    !previous ||
    !campaigns.some(
      campaign => campaign.id === previous
    )
  ) {
    state.selectedCinemaCampaignId = campaigns[0].id;
  }

  for (const campaign of campaigns) {
    const option = document.createElement("option");
    option.value = campaign.id;
    option.textContent =
      `${safeText(campaign.code)} — ${safeText(campaign.title)}`;

    els.cinemaCampaignSelect.appendChild(option);
  }

  els.cinemaCampaignSelect.value =
    state.selectedCinemaCampaignId;

  return campaigns;
}

function renderCinemaEpisodeOptions() {
  const episodes =
    state.selectedCinemaCampaignId
      ? cinemaEpisodesForCampaign(
          state.selectedCinemaCampaignId
        )
      : [];

  els.cinemaEpisodeSelect.innerHTML = "";

  if (!episodes.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent =
      "Nenhum episódio com vídeo";

    els.cinemaEpisodeSelect.appendChild(option);

    state.selectedCinemaEpisodeId = null;
    els.cinemaEpisodeSelect.disabled = true;
    els.cinemaPlayBtn.disabled = true;
    els.cinemaEmpty.classList.remove("hidden");
    clearCinemaPlayer();

    return [];
  }

  els.cinemaEpisodeSelect.disabled = false;
  els.cinemaPlayBtn.disabled = false;
  els.cinemaEmpty.classList.add("hidden");

  if (
    !state.selectedCinemaEpisodeId ||
    !episodes.some(
      episode =>
        episode.id ===
        state.selectedCinemaEpisodeId
    )
  ) {
    state.selectedCinemaEpisodeId =
      episodes[0].id;
  }

  for (const episode of episodes) {
    const option =
      document.createElement("option");

    option.value = episode.id;

    option.textContent =
      `EP${String(
        episode.number || 0
      ).padStart(2, "0")} — ${safeText(
        episode.title,
        "Sem título"
      )}`;

    els.cinemaEpisodeSelect.appendChild(
      option
    );
  }

  els.cinemaEpisodeSelect.value =
    state.selectedCinemaEpisodeId;

  return episodes;
}

function renderCinema() {
  renderCinemaPlaylists();

  const campaigns =
    renderCinemaCampaignOptions();

  if (!campaigns.length) {
    els.cinemaEpisodeSelect.innerHTML =
      `<option>Nenhum episódio disponível</option>`;

    els.cinemaEpisodeSelect.disabled = true;
    els.cinemaPlayBtn.disabled = true;
    els.cinemaEmpty.classList.remove("hidden");
    clearCinemaPlayer();
    return;
  }

  renderCinemaEpisodeOptions();
}


function cinemaEpisodeSequence(campaignId) {
  return state.episodes
    .filter(episode => episode.campaignId === campaignId)
    .sort((a, b) =>
      Number(a.number || 0) - Number(b.number || 0) ||
      String(a.date || "").localeCompare(String(b.date || "")) ||
      String(a.title || "").localeCompare(String(b.title || ""), "pt")
    );
}

function previousCinemaEpisodeForRecap(episode) {
  if (!episode?.campaignId) return null;

  const sequence = cinemaEpisodeSequence(episode.campaignId);
  const index = sequence.findIndex(item => item.id === episode.id);

  return index > 0
    ? sequence[index - 1]
    : null;
}

function resetCinemaRecapModalState() {
  state.pendingCinemaEpisodeId = null;
  state.pendingCinemaRecapEpisodeId = null;

  els.cinemaRecapPrompt?.classList.remove("hidden");
  els.cinemaRecapReader?.classList.add("hidden");

  if (els.cinemaRecapSkipSession) {
    els.cinemaRecapSkipSession.checked = false;
  }
}

function applyCinemaRecapSessionPreference() {
  if (els.cinemaRecapSkipSession?.checked) {
    state.cinemaRecapSkipSession = true;
  }
}

function requestCinemaEpisodeStart(
  episodeId = state.selectedCinemaEpisodeId
) {
  if (!episodeId) return;

  const episode = state.episodes.find(
    item => item.id === episodeId
  );

  if (!episode) return;

  if (
    state.cinemaRecapSkipSession ||
    !extractYouTubeId(episode.youtubeUrl)
  ) {
    playCinemaEpisodeNow(episodeId);
    return;
  }

  const previous = previousCinemaEpisodeForRecap(episode);
  const recap = String(previous?.recap || "").trim();

  if (!previous || !recap) {
    playCinemaEpisodeNow(episodeId);
    return;
  }

  const campaign = state.campaigns.find(
    item => item.id === episode.campaignId
  );

  state.pendingCinemaEpisodeId = episode.id;
  state.pendingCinemaRecapEpisodeId = previous.id;

  els.cinemaRecapPrompt.classList.remove("hidden");
  els.cinemaRecapReader.classList.add("hidden");
  els.cinemaRecapSkipSession.checked = false;

  els.cinemaRecapSourceCode.textContent =
    `EP${String(previous.number || 0).padStart(2, "0")}`;

  els.cinemaRecapSourceTitle.textContent =
    safeText(
      previous.title,
      `Episódio ${previous.number || "?"}`
    );

  els.cinemaRecapTargetTitle.textContent =
    `EP${String(episode.number || 0).padStart(2, "0")} — ${safeText(
      episode.title,
      `Episódio ${episode.number || "?"}`
    )}`;

  els.cinemaRecapReaderCampaign.textContent =
    safeText(campaign?.title, "FEATHER ARCHIVE");

  els.cinemaRecapReaderCode.textContent =
    `EP${String(previous.number || 0).padStart(2, "0")}`;

  els.cinemaRecapReaderTitle.textContent =
    safeText(
      previous.title,
      `Episódio ${previous.number || "?"}`
    );

  els.cinemaRecapText.textContent = recap;

  els.cinemaRecapNextEpisode.textContent =
    `EP${String(episode.number || 0).padStart(2, "0")} — ${safeText(
      episode.title,
      `Episódio ${episode.number || "?"}`
    )}`;

  els.cinemaRecapStartBtn.textContent =
    `COMEÇAR EP${String(episode.number || 0).padStart(2, "0")}`;

  openModal(els.cinemaRecapModal);
}

function showPendingCinemaRecap() {
  const target = state.episodes.find(
    item => item.id === state.pendingCinemaEpisodeId
  );

  const source = state.episodes.find(
    item => item.id === state.pendingCinemaRecapEpisodeId
  );

  if (!target || !source || !String(source.recap || "").trim()) {
    const targetId = state.pendingCinemaEpisodeId;
    closeModal(els.cinemaRecapModal);
    resetCinemaRecapModalState();

    if (targetId) {
      playCinemaEpisodeNow(targetId);
    }
    return;
  }

  applyCinemaRecapSessionPreference();

  els.cinemaRecapPrompt.classList.add("hidden");
  els.cinemaRecapReader.classList.remove("hidden");
}

function skipPendingCinemaRecap() {
  const targetId = state.pendingCinemaEpisodeId;

  applyCinemaRecapSessionPreference();
  closeModal(els.cinemaRecapModal);
  resetCinemaRecapModalState();

  if (targetId) {
    playCinemaEpisodeNow(targetId);
  }
}

function startPendingCinemaEpisodeAfterRecap() {
  const targetId = state.pendingCinemaEpisodeId;

  closeModal(els.cinemaRecapModal);
  resetCinemaRecapModalState();

  if (targetId) {
    playCinemaEpisodeNow(targetId);
  }
}

function playCinemaEpisodeNow(
  episodeId = state.selectedCinemaEpisodeId
) {
  if (!episodeId) return;

  const episodes =
    cinemaEpisodesForCampaign(
      state.selectedCinemaCampaignId
    );

  const index =
    episodes.findIndex(
      episode => episode.id === episodeId
    );

  if (index < 0) return;

  const episode = episodes[index];

  const campaign =
    state.campaigns.find(
      item =>
        item.id === episode.campaignId
    );

  const embedUrl =
    youtubeEmbedUrl(
      episode.youtubeUrl,
      true
    );

  if (!embedUrl) {
    showToast(
      "LINK DO YOUTUBE INVÁLIDO."
    );
    return;
  }

  state.selectedCinemaEpisodeId =
    episode.id;

  els.cinemaEpisodeSelect.value =
    episode.id;

  els.cinemaEpisodeCode.textContent =
    `${safeText(
      campaign?.code,
      "ARQ"
    )}-${String(
      episode.number || 0
    ).padStart(3, "0")}`;

  els.cinemaEpisodeTitle.textContent =
    safeText(
      episode.title,
      `Episódio ${episode.number || "?"}`
    );

  els.cinemaYoutubeLink.href =
    safeHttpUrl(episode.youtubeUrl) || "#";

  els.cinemaPlayer.src =
    embedUrl;

  els.cinemaScreening.classList.remove(
    "hidden"
  );

  els.cinemaPrevBtn.disabled =
    index === 0;

  els.cinemaNextBtn.disabled =
    index === episodes.length - 1;

  els.cinemaPrevBtn.dataset.episodeId =
    index > 0
      ? episodes[index - 1].id
      : "";

  els.cinemaNextBtn.dataset.episodeId =
    index < episodes.length - 1
      ? episodes[index + 1].id
      : "";

  els.cinemaPositionText.textContent =
    `${index + 1} / ${episodes.length}`;

  renderCinemaPlaylists();

  setTimeout(() => {
    els.cinemaScreening.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }, 80);
}



/* =========================================================
   FEATHER LORE
   ========================================================= */

const LORE_LOCAL_PREFIX = "featherLoreProgress:";

function loreBookById(id) {
  return state.loreBooks.find(book => book.id === id) || null;
}

function loreCampaign(book) {
  return state.campaigns.find(campaign => campaign.id === book?.campaignId) || null;
}

function loreChaptersForBook(bookId) {
  return state.loreChapters
    .filter(chapter => chapter.bookId === bookId)
    .sort((a, b) => Number(a.order || 0) - Number(b.order || 0) || (a.title || "").localeCompare(b.title || "", "pt"));
}

function visibleLoreBooks() {
  return [...state.loreBooks]
    .filter(book => isAdmin() || book.visible !== false)
    .sort((a, b) => {
      const ca = loreCampaign(a);
      const cb = loreCampaign(b);
      const campaignCompare = (ca?.title || "").localeCompare(cb?.title || "", "pt");
      return campaignCompare || (a.title || "").localeCompare(b.title || "", "pt");
    });
}

function loreParagraphs(chapter) {
  const content = String(chapter?.content || "").replace(/\r\n/g, "\n").trim();
  if (!content) return [];

  const blocks = content
    .split(/\n\s*\n+/)
    .map(value => value.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);

  if (blocks.length > 1) return blocks;

  const lines = content
    .split("\n")
    .map(value => value.trim())
    .filter(Boolean);

  return lines.length > 1 ? lines : blocks;
}

function splitLoreTextPart(text, maxChars) {
  const parts = [];
  let remaining = String(text || "");
  let offset = 0;

  while (remaining.length > maxChars) {
    let cut = remaining.lastIndexOf(" ", maxChars);
    if (cut < Math.floor(maxChars * 0.55)) cut = maxChars;
    const part = remaining.slice(0, cut).trim();
    if (part) parts.push({ text: part, offset });
    offset += cut;
    remaining = remaining.slice(cut).trimStart();
    offset = String(text || "").length - remaining.length;
  }

  if (remaining.trim()) {
    parts.push({ text: remaining.trim(), offset });
  }

  return parts;
}

function lorePageCapacity() {
  const mobile = window.matchMedia("(max-width: 760px)").matches;
  const base = mobile ? 860 : 1320;
  return Math.max(540, Math.round(base / Math.pow(state.loreFontScale || 1, 1.32)));
}

function buildLorePages(bookId) {
  const chapters = loreChaptersForBook(bookId);
  const capacity = lorePageCapacity();
  const pages = [];

  for (const chapter of chapters) {
    const paragraphs = loreParagraphs(chapter);
    let current = null;
    let used = 0;

    const newPage = startsChapter => {
      current = {
        pageNumber: pages.length + 1,
        chapterId: chapter.id,
        chapterTitle: chapter.title || "Capítulo",
        chapterSubtitle: chapter.subtitle || "",
        chapterOrder: Number(chapter.order || 0),
        startsChapter,
        blocks: []
      };
      pages.push(current);
      used = startsChapter ? 300 : 0;
    };

    newPage(true);

    if (!paragraphs.length) {
      current.blocks.push({
        chapterId: chapter.id,
        paragraphIndex: 0,
        charOffset: 0,
        text: "Este capítulo ainda não tem texto publicado.",
        placeholder: true
      });
      continue;
    }

    paragraphs.forEach((paragraph, paragraphIndex) => {
      const pieces = splitLoreTextPart(paragraph, Math.max(500, capacity - 120));

      pieces.forEach(piece => {
        const cost = piece.text.length + 90;
        if (current.blocks.length && used + cost > capacity) {
          newPage(false);
        }

        current.blocks.push({
          chapterId: chapter.id,
          paragraphIndex,
          charOffset: piece.offset,
          text: piece.text
        });
        used += cost;
      });
    });
  }

  return pages;
}

function lorePointerKey(pointer) {
  if (!pointer) return "";
  return `${pointer.chapterId || ""}:${Number(pointer.paragraphIndex || 0)}:${Number(pointer.charOffset || 0)}`;
}

function lorePageIndexForPointer(pointer, pages = state.lorePages) {
  if (!pointer || !pages.length) return 0;

  let fallback = pages.findIndex(page => page.chapterId === pointer.chapterId);
  if (fallback < 0) fallback = 0;

  for (let pageIndex = 0; pageIndex < pages.length; pageIndex += 1) {
    const blocks = pages[pageIndex].blocks || [];
    for (const block of blocks) {
      if (
        block.chapterId === pointer.chapterId &&
        Number(block.paragraphIndex) === Number(pointer.paragraphIndex) &&
        Number(block.charOffset || 0) <= Number(pointer.charOffset || 0)
      ) {
        fallback = pageIndex;
      }
    }
  }

  return fallback;
}

function loreSpreadStart(pageIndex) {
  const mobile = window.matchMedia("(max-width: 760px)").matches;
  const safe = Math.max(0, Math.min(Number(pageIndex || 0), Math.max(0, state.lorePages.length - 1)));
  return mobile ? safe : Math.floor(safe / 2) * 2;
}

function currentLorePagePointer() {
  if (state.loreSpeechPointer) return {...state.loreSpeechPointer};
  const page = state.lorePages[state.lorePageIndex] || state.lorePages[0];
  const block = page?.blocks?.[0];
  if (!block) return null;

  return {
    chapterId: block.chapterId,
    paragraphIndex: Number(block.paragraphIndex || 0),
    charOffset: Number(block.charOffset || 0)
  };
}

function loreLocalKey(bookId) {
  return `${LORE_LOCAL_PREFIX}${bookId}`;
}

function readLocalLoreProgress(bookId) {
  try {
    const value = localStorage.getItem(loreLocalKey(bookId));
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

function loreProgressForBook(bookId) {
  return state.loreProgress[bookId] || readLocalLoreProgress(bookId) || null;
}

function loreProgressUpdatedMs(progress) {
  return Number(progress?.updatedAtMs || 0) || timestampToMs(progress?.updatedAt) || 0;
}

function loreProgressPercent(bookId, progress = loreProgressForBook(bookId)) {
  if (!progress) return 0;
  const chapters = loreChaptersForBook(bookId);
  const pointers = [];

  chapters.forEach(chapter => {
    loreParagraphs(chapter).forEach((paragraph, index) => {
      pointers.push({ chapterId: chapter.id, paragraphIndex: index, length: Math.max(1, paragraph.length) });
    });
  });

  if (!pointers.length) return 0;
  let index = pointers.findIndex(pointer => pointer.chapterId === progress.chapterId && Number(pointer.paragraphIndex) === Number(progress.paragraphIndex));
  if (index < 0) return 0;

  const current = pointers[index];
  const fraction = Math.min(1, Math.max(0, Number(progress.charOffset || 0) / current.length));
  const raw = (index + fraction) / Math.max(1, pointers.length);
  return Math.max(1, Math.min(100, Math.round(raw * 100)));
}

function loreProgressLocation(bookId, progress) {
  if (!progress) return "Ainda não começaste";
  const chapter = state.loreChapters.find(item => item.id === progress.chapterId);
  return chapter ? `CAPÍTULO ${String(chapter.order || "—").padStart(2, "0")} // ${safeText(chapter.title)}` : "POSIÇÃO GUARDADA";
}

async function saveLoreProgress(manual = false) {
  const book = loreBookById(state.selectedLoreBookId);
  if (!book || !state.loreBookOpened) return;

  const pointer = currentLorePagePointer();
  if (!pointer) return;

  const progress = {
    bookId: book.id,
    chapterId: pointer.chapterId,
    paragraphIndex: Number(pointer.paragraphIndex || 0),
    charOffset: Number(pointer.charOffset || 0),
    mode: state.loreListening ? "listen" : "read",
    fontScale: Number(state.loreFontScale || 1),
    theme: state.loreTheme || "paper",
    updatedAtMs: Date.now()
  };

  try {
    localStorage.setItem(loreLocalKey(book.id), JSON.stringify(progress));
  } catch {}

  state.loreProgress[book.id] = {...(state.loreProgress[book.id] || {}), ...progress};
  renderLoreProgressUi();
  renderLoreBookmarkRibbon();

  if (state.user) {
    try {
      await setDoc(
        doc(db, "loreProgress", `${state.user.uid}_${book.id}`),
        {
          ...progress,
          userId: state.user.uid,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );

      if (manual) showToast("LORE // MARCADOR SINCRONIZADO.");
    } catch (error) {
      console.error("[FEATHER] Erro ao sincronizar Lore:", error);
      if (manual) showToast("LORE // Guardado neste dispositivo.");
    }
  } else if (manual) {
    showToast("LORE // MARCADOR GUARDADO NESTE DISPOSITIVO.");
  }
}

function startLoreProgressListener(user) {
  if (state.loreProgressUnsubscribe) {
    state.loreProgressUnsubscribe();
    state.loreProgressUnsubscribe = null;
  }

  state.loreProgress = {};

  if (!user) {
    renderLoreView();
    return;
  }

  const ownProgress = query(
    collection(db, "loreProgress"),
    where("userId", "==", user.uid)
  );

  state.loreProgressUnsubscribe = onSnapshot(
    ownProgress,
    snapshot => {
      const next = {};
      snapshot.docs.forEach(item => {
        const value = item.data();
        if (value.bookId) next[value.bookId] = { id: item.id, ...value };
      });
      state.loreProgress = next;
      renderLoreView();
    },
    error => {
      console.error("[FEATHER] Erro ao ler progresso Lore:", error);
    }
  );
}

function renderLoreContinue() {
  const books = visibleLoreBooks();
  const candidates = books
    .map(book => ({ book, progress: loreProgressForBook(book.id) }))
    .filter(item => item.progress)
    .sort((a, b) => loreProgressUpdatedMs(b.progress) - loreProgressUpdatedMs(a.progress));

  const latest = candidates[0];
  els.loreContinueCard.classList.toggle("hidden", !latest);
  if (!latest) return;

  const percent = loreProgressPercent(latest.book.id, latest.progress);
  els.loreContinueTitle.textContent = safeText(latest.book.title);
  els.loreContinueLocation.textContent = loreProgressLocation(latest.book.id, latest.progress);
  els.loreContinuePercent.textContent = `${percent}%`;
  els.loreContinueBar.style.width = `${percent}%`;
  els.loreContinueCard.onclick = () => openLoreBook(latest.book.id, true);
}

function createLoreBookCard(book) {
  const campaign = loreCampaign(book);
  const chapters = loreChaptersForBook(book.id);
  const progress = loreProgressForBook(book.id);
  const percent = loreProgressPercent(book.id, progress);
  const cover = safeHttpUrl(book.coverUrl) || safeHttpUrl(campaign?.coverUrl);

  const article = document.createElement("article");
  article.className = "lore-book-card";

  const visual = document.createElement("div");
  visual.className = "lore-book-card-cover";
  if (cover) {
    visual.style.backgroundImage = `linear-gradient(180deg,rgba(8,7,6,.04),rgba(8,7,6,.74)),url("${cover.replace(/\"/g, "%22")}")`;
  }

  const status = document.createElement("span");
  status.className = "lore-book-status";
  status.textContent = safeText(book.status, "CONCLUÍDA");
  visual.appendChild(status);

  const content = document.createElement("div");
  content.className = "lore-book-card-copy";

  const code = document.createElement("span");
  code.className = "eyebrow";
  code.textContent = `${safeText(campaign?.code, "LORE")} // ${chapters.length} ${chapters.length === 1 ? "CAPÍTULO" : "CAPÍTULOS"}`;

  const title = document.createElement("h3");
  title.textContent = safeText(book.title);

  const subtitle = document.createElement("p");
  subtitle.textContent = safeText(book.subtitle || book.summary, "História completa disponível no Feather Lore.");

  const footer = document.createElement("div");
  footer.className = "lore-book-card-footer";

  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn";
  button.textContent = progress ? `CONTINUAR // ${percent}%` : "ABRIR LIVRO";
  button.addEventListener("click", () => openLoreBook(book.id, Boolean(progress)));

  footer.appendChild(button);

  if (progress) {
    const track = document.createElement("i");
    const bar = document.createElement("b");
    bar.style.width = `${percent}%`;
    track.appendChild(bar);
    footer.appendChild(track);
  }

  content.append(code, title, subtitle, footer);
  article.append(visual, content);
  return article;
}

function renderLoreLibrary() {
  const books = visibleLoreBooks();
  els.loreLibraryMeta.textContent = `${books.length} ${books.length === 1 ? "LIVRO" : "LIVROS"}`;
  els.loreBookGrid.innerHTML = "";

  if (!books.length) {
    els.loreBookGrid.innerHTML = `<div class="lore-empty"><span>SEM LIVROS PUBLICADOS</span><p>Quando uma história for adicionada, aparece aqui.</p></div>`;
  } else {
    books.forEach(book => els.loreBookGrid.appendChild(createLoreBookCard(book)));
  }

  renderLoreContinue();
}

function renderLoreCover(book) {
  const campaign = loreCampaign(book);
  const cover = safeHttpUrl(book.coverUrl) || safeHttpUrl(campaign?.coverUrl);

  els.loreReaderCode.textContent = `${safeText(campaign?.code, "LORE")} // FEATHER LORE`;
  els.loreReaderTitle.textContent = safeText(book.title);
  els.loreCoverTitle.textContent = safeText(book.title);
  els.loreCoverSubtitle.textContent = safeText(book.subtitle, "A História Completa");
  els.loreCoverStatus.textContent = safeText(book.status, "CONCLUÍDA");
  els.loreCoverSummary.textContent = safeText(book.summary, "Abre o livro para começar a história.");

  els.loreCoverArtwork.style.backgroundImage = cover
    ? `url("${cover.replace(/\"/g, "%22")}")`
    : "linear-gradient(145deg,#352719,#11100e 70%)";

  const progress = loreProgressForBook(book.id);
  els.loreContinueBookBtn.classList.toggle("hidden", !progress);
  if (progress) {
    els.loreContinueBookBtn.textContent = `🔖 CONTINUAR // ${loreProgressPercent(book.id, progress)}%`;
  }
}

function renderLorePage(element, page, side = "left") {
  element.innerHTML = "";
  element.dataset.pageNumber = page ? String(page.pageNumber || "") : "";

  if (!page) {
    element.classList.add("blank");
    return;
  }

  element.classList.remove("blank");

  const paperTop = document.createElement("div");
  paperTop.className = "lore-page-running-head";
  paperTop.innerHTML = `<span>FEATHER LORE</span><small>${safeText(page.chapterTitle)}</small>`;
  element.appendChild(paperTop);

  const content = document.createElement("div");
  content.className = "lore-page-content";
  content.style.setProperty("--lore-font-scale", String(state.loreFontScale || 1));

  if (page.startsChapter) {
    const chapterHead = document.createElement("header");
    chapterHead.className = "lore-chapter-head";

    const order = document.createElement("span");
    order.textContent = `CAPÍTULO ${String(page.chapterOrder || "—").padStart(2, "0")}`;

    const title = document.createElement("h2");
    title.textContent = safeText(page.chapterTitle);

    chapterHead.append(order, title);

    if (page.chapterSubtitle) {
      const subtitle = document.createElement("p");
      subtitle.textContent = page.chapterSubtitle;
      chapterHead.appendChild(subtitle);
    }

    content.appendChild(chapterHead);
  }

  for (const block of page.blocks || []) {
    const paragraph = document.createElement("p");
    paragraph.textContent = block.text;
    paragraph.dataset.lorePointer = lorePointerKey(block);

    if (lorePointerKey(block) === lorePointerKey(state.loreSpeechPointer)) {
      paragraph.classList.add("is-speaking");
    }

    if (block.placeholder) paragraph.classList.add("placeholder");
    content.appendChild(paragraph);
  }

  element.appendChild(content);

  const number = document.createElement("span");
  number.className = "lore-page-number";
  number.textContent = page.pageNumber;
  element.appendChild(number);
}

function renderLoreProgressUi() {
  const book = loreBookById(state.selectedLoreBookId);
  if (!book) return;

  const pointer = currentLorePagePointer() || loreProgressForBook(book.id);
  const tempProgress = pointer ? { ...pointer } : null;
  const percent = tempProgress ? loreProgressPercent(book.id, tempProgress) : 0;
  els.loreReaderProgressText.textContent = `${percent}%`;
  els.loreReaderProgressBar.style.width = `${percent}%`;
}

function renderLoreBookmarkRibbon() {
  const book = loreBookById(state.selectedLoreBookId);
  const saved = loreProgressForBook(book?.id);
  if (!book || !saved || !state.loreBookOpened) {
    els.loreBookmarkRibbon.classList.add("hidden");
    return;
  }

  const savedPage = lorePageIndexForPointer(saved);
  const step = window.matchMedia("(max-width: 760px)").matches ? 1 : 2;
  const currentStart = state.lorePageIndex;
  const visible = savedPage >= currentStart && savedPage < currentStart + step;
  els.loreBookmarkRibbon.classList.toggle("hidden", !visible);
}

function renderLoreToc() {
  const chapters = loreChaptersForBook(state.selectedLoreBookId);
  els.loreTocList.innerHTML = "";

  chapters.forEach(chapter => {
    const pageIndex = state.lorePages.findIndex(page => page.chapterId === chapter.id);
    const button = document.createElement("button");
    button.type = "button";
    button.innerHTML = `<span>${String(chapter.order || "—").padStart(2, "0")}</span><strong></strong><small>PÁG. ${pageIndex >= 0 ? pageIndex + 1 : "—"}</small>`;
    button.querySelector("strong").textContent = safeText(chapter.title);
    button.addEventListener("click", () => {
      els.loreTocPanel.classList.add("hidden");
      if (pageIndex >= 0) goToLorePage(pageIndex, pageIndex >= state.lorePageIndex ? 1 : -1, false);
    });
    els.loreTocList.appendChild(button);
  });
}

function renderLorePages() {
  const book = loreBookById(state.selectedLoreBookId);
  if (!book || !state.loreBookOpened) return;

  if (!state.lorePages.length) state.lorePages = buildLorePages(book.id);
  state.lorePageIndex = loreSpreadStart(state.lorePageIndex);

  const mobile = window.matchMedia("(max-width: 760px)").matches;
  const left = state.lorePages[state.lorePageIndex] || null;
  const right = mobile ? null : state.lorePages[state.lorePageIndex + 1] || null;

  renderLorePage(els.lorePageLeft, left, "left");
  renderLorePage(els.lorePageRight, right, "right");
  els.lorePageRight.classList.toggle("hidden", mobile);

  els.loreBookShell.dataset.theme = state.loreTheme || "paper";
  els.lorePrevPageBtn.disabled = state.lorePageIndex <= 0;
  els.loreNextPageBtn.disabled = state.lorePageIndex + (mobile ? 1 : 2) >= state.lorePages.length;

  $$(".lore-theme-btn").forEach(button => button.classList.toggle("active", button.dataset.loreTheme === state.loreTheme));

  renderLoreToc();
  renderLoreProgressUi();
  renderLoreBookmarkRibbon();
  renderLoreListenStatus();
}

function startLoreBook(continueReading = false) {
  const book = loreBookById(state.selectedLoreBookId);
  if (!book) return;

  stopLoreListening(false);
  state.loreBookOpened = true;
  state.lorePages = buildLorePages(book.id);

  const progress = continueReading ? loreProgressForBook(book.id) : null;
  if (progress) {
    state.loreFontScale = Number(progress.fontScale || 1);
    state.loreTheme = progress.theme || "paper";
    state.lorePageIndex = loreSpreadStart(lorePageIndexForPointer(progress, state.lorePages));
  } else {
    state.lorePageIndex = 0;
  }

  els.loreCoverScreen.classList.add("hidden");
  els.loreBookReader.classList.remove("hidden");
  renderLorePages();
}

function openLoreBook(bookId, continueReading = false) {
  const book = loreBookById(bookId);
  if (!book) return;

  state.selectedLoreBookId = book.id;
  state.loreReaderActive = true;
  state.loreBookOpened = false;
  state.lorePageIndex = 0;
  state.lorePages = [];
  state.loreSpeechPointer = null;

  const progress = loreProgressForBook(book.id);
  if (progress) {
    state.loreFontScale = Number(progress.fontScale || 1);
    state.loreTheme = progress.theme || "paper";
  } else {
    state.loreFontScale = 1;
    state.loreTheme = "paper";
  }

  renderLoreView();
  if (continueReading && progress) startLoreBook(true);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function closeLoreBook() {
  if (state.loreBookOpened) saveLoreProgress(false);
  stopLoreListening(false);
  state.loreReaderActive = false;
  state.loreBookOpened = false;
  state.selectedLoreBookId = null;
  state.lorePages = [];
  state.loreSpeechPointer = null;
  renderLoreView();
}

function renderLoreView() {
  if (!els.loreView) return;

  const book = loreBookById(state.selectedLoreBookId);
  const readerActive = state.loreReaderActive && Boolean(book);

  els.loreLibraryPanel.classList.toggle("hidden", readerActive);
  els.loreReaderPanel.classList.toggle("hidden", !readerActive);

  if (!readerActive) {
    renderLoreLibrary();
    return;
  }

  renderLoreCover(book);
  els.loreCoverScreen.classList.toggle("hidden", state.loreBookOpened);
  els.loreBookReader.classList.toggle("hidden", !state.loreBookOpened);
  els.loreSyncNote.textContent = state.user
    ? "🔖 Progresso sincronizado com a tua conta Feather."
    : "🔖 Entra na tua conta para sincronizar o progresso entre dispositivos.";

  if (state.loreBookOpened) {
    if (!state.lorePages.length) state.lorePages = buildLorePages(book.id);
    renderLorePages();
  }
}

function goToLorePage(targetPage, direction = 1, animate = true) {
  if (!state.lorePages.length || state.loreTurning) return;

  const mobile = window.matchMedia("(max-width: 760px)").matches;
  const max = Math.max(0, state.lorePages.length - 1);
  const target = loreSpreadStart(Math.max(0, Math.min(targetPage, max)));
  if (target === state.lorePageIndex) return;

  const finish = () => {
    state.lorePageIndex = target;
    renderLorePages();
    saveLoreProgress(false);
  };

  if (!animate) {
    finish();
    return;
  }

  state.loreTurning = true;
  const source = direction > 0
    ? (mobile ? els.lorePageLeft : els.lorePageRight)
    : els.lorePageLeft;

  els.loreTurnPage.innerHTML = source.innerHTML;
  els.loreTurnPage.className = `lore-page lore-turn-page ${direction > 0 ? "from-right" : "from-left"}`;

  requestAnimationFrame(() => {
    requestAnimationFrame(() => els.loreTurnPage.classList.add(direction > 0 ? "turn-next" : "turn-prev"));
  });

  setTimeout(finish, 245);
  setTimeout(() => {
    els.loreTurnPage.className = "lore-page lore-turn-page hidden";
    els.loreTurnPage.innerHTML = "";
    state.loreTurning = false;
  }, 540);
}

function changeLoreFont(scale) {
  const pointer = currentLorePagePointer();
  state.loreFontScale = Math.max(.82, Math.min(1.28, Number(scale || 1)));
  state.lorePages = buildLorePages(state.selectedLoreBookId);
  state.lorePageIndex = loreSpreadStart(lorePageIndexForPointer(pointer, state.lorePages));
  renderLorePages();
  saveLoreProgress(false);
}

function applyLorePronunciation(text, bookId) {
  let output = String(text || "");
  const items = state.lorePronunciations
    .filter(item => !item.bookId || item.bookId === bookId)
    .filter(item => String(item.written || "").trim() && String(item.spoken || "").trim())
    .sort((a, b) => String(b.written || "").length - String(a.written || "").length);

  for (const item of items) {
    const escaped = String(item.written).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    try {
      output = output.replace(new RegExp(escaped, "gi"), item.spoken);
    } catch {}
  }

  return output;
}

function flattenedLoreSpeechBlocks() {
  return state.lorePages.flatMap((page, pageIndex) =>
    (page.blocks || [])
      .filter(block => !block.placeholder)
      .map(block => ({ ...block, pageIndex, chapterTitle: page.chapterTitle }))
  );
}

function renderLoreListenStatus() {
  els.loreListenBar.classList.toggle("hidden", !state.loreListening);
  els.loreListenBtn.classList.toggle("active", state.loreListening);
  els.loreListenPlayBtn.textContent = state.loreSpeechPaused ? "▶" : "Ⅱ";

  const block = flattenedLoreSpeechBlocks()[state.loreSpeechBlockIndex];
  els.loreListenChapter.textContent = block ? safeText(block.chapterTitle) : "PRONTO PARA NARRAR";

  $$('[data-lore-rate]').forEach(button => {
    button.classList.toggle("active", Number(button.dataset.loreRate) === Number(state.loreSpeechRate));
  });
}

function loreVoice() {
  const voices = window.speechSynthesis?.getVoices?.() || [];
  return voices.find(voice => /^pt-PT$/i.test(voice.lang)) || voices.find(voice => /^pt/i.test(voice.lang)) || voices[0] || null;
}

function findLoreSpeechIndex(pointer) {
  const blocks = flattenedLoreSpeechBlocks();
  if (!blocks.length) return -1;
  if (!pointer) return 0;

  let best = blocks.findIndex(block => lorePointerKey(block) === lorePointerKey(pointer));
  if (best >= 0) return best;

  best = blocks.findIndex(block => block.chapterId === pointer.chapterId && Number(block.paragraphIndex) === Number(pointer.paragraphIndex));
  return best >= 0 ? best : 0;
}

function speakLoreBlock(index, withPageTurn = true) {
  if (!("speechSynthesis" in window)) {
    showToast("LORE // Este navegador não suporta narração.");
    return;
  }

  const blocks = flattenedLoreSpeechBlocks();
  if (!blocks.length) return;

  const safeIndex = Math.max(0, Math.min(index, blocks.length - 1));
  const block = blocks[safeIndex];
  const spreadTarget = loreSpreadStart(block.pageIndex);

  const doSpeak = () => {
    window.speechSynthesis.cancel();
    state.loreSpeechBlockIndex = safeIndex;
    state.loreSpeechPointer = {
      chapterId: block.chapterId,
      paragraphIndex: block.paragraphIndex,
      charOffset: block.charOffset
    };
    state.loreSpeechPaused = false;
    renderLorePages();

    const utterance = new SpeechSynthesisUtterance(applyLorePronunciation(block.text, state.selectedLoreBookId));
    utterance.lang = "pt-PT";
    utterance.rate = Number(state.loreSpeechRate || 1);
    const voice = loreVoice();
    if (voice) utterance.voice = voice;

    utterance.onstart = () => {
      renderLoreListenStatus();
      renderLorePages();
    };

    utterance.onend = () => {
      if (!state.loreListening || state.loreSpeechPaused) return;
      if (safeIndex + 1 >= blocks.length) {
        stopLoreListening(true);
        return;
      }
      speakLoreBlock(safeIndex + 1, true);
    };

    utterance.onerror = event => {
      if (event.error !== "interrupted" && event.error !== "canceled") {
        console.error("[FEATHER] Erro de narração Lore:", event.error);
      }
    };

    window.speechSynthesis.speak(utterance);
    saveLoreProgress(false);
  };

  if (spreadTarget !== state.lorePageIndex && withPageTurn) {
    goToLorePage(spreadTarget, spreadTarget > state.lorePageIndex ? 1 : -1, true);
    setTimeout(doSpeak, 570);
  } else {
    state.lorePageIndex = spreadTarget;
    renderLorePages();
    doSpeak();
  }
}

function startLoreListening() {
  if (!("speechSynthesis" in window)) {
    showToast("LORE // O teu navegador não suporta leitura em voz alta.");
    return;
  }

  if (!state.loreBookOpened) startLoreBook(Boolean(loreProgressForBook(state.selectedLoreBookId)));
  state.loreListening = true;
  const pointer = currentLorePagePointer();
  const index = findLoreSpeechIndex(pointer);
  state.loreSpeechBlockIndex = Math.max(0, index);
  renderLoreListenStatus();
  speakLoreBlock(state.loreSpeechBlockIndex, false);
}

function toggleLoreSpeechPause() {
  if (!state.loreListening) {
    startLoreListening();
    return;
  }

  if (state.loreSpeechPaused) {
    window.speechSynthesis.resume();
    state.loreSpeechPaused = false;
  } else {
    window.speechSynthesis.pause();
    state.loreSpeechPaused = true;
  }

  renderLoreListenStatus();
}

function stopLoreListening(showMessage = false) {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  state.loreListening = false;
  state.loreSpeechPaused = false;
  state.loreSpeechBlockIndex = -1;
  state.loreSpeechPointer = null;
  renderLoreListenStatus();
  if (state.loreBookOpened) renderLorePages();
  if (showMessage) showToast("LORE // NARRAÇÃO TERMINADA.");
}

function jumpLoreSpeech(delta) {
  if (!state.loreListening) startLoreListening();
  const blocks = flattenedLoreSpeechBlocks();
  if (!blocks.length) return;
  const next = Math.max(0, Math.min((state.loreSpeechBlockIndex < 0 ? 0 : state.loreSpeechBlockIndex) + delta, blocks.length - 1));
  speakLoreBlock(next, true);
}

function setLoreSpeechRate(rate) {
  state.loreSpeechRate = Number(rate || 1);
  renderLoreListenStatus();
  if (state.loreListening && state.loreSpeechBlockIndex >= 0) {
    speakLoreBlock(state.loreSpeechBlockIndex, false);
  }
}

function renderLoreAdminOptions() {
  if (!isAdmin()) return;

  const campaigns = [...state.campaigns].sort((a, b) => (a.title || "").localeCompare(b.title || "", "pt"));
  const oldCampaign = els.loreBookCampaignSelect.value;
  els.loreBookCampaignSelect.innerHTML = "";
  campaigns.forEach(campaign => {
    const option = document.createElement("option");
    option.value = campaign.id;
    option.textContent = `${safeText(campaign.code)} — ${safeText(campaign.title)}`;
    els.loreBookCampaignSelect.appendChild(option);
  });
  if (oldCampaign && campaigns.some(item => item.id === oldCampaign)) els.loreBookCampaignSelect.value = oldCampaign;

  const books = [...state.loreBooks].sort((a, b) => (a.title || "").localeCompare(b.title || "", "pt"));
  const chapterCurrent = els.loreChapterBookSelect.value;
  const pronunciationCurrent = els.lorePronunciationBookSelect.value;
  els.loreChapterBookSelect.innerHTML = "";
  els.lorePronunciationBookSelect.innerHTML = '<option value="">GLOBAL // TODOS OS LIVROS</option>';

  books.forEach(book => {
    const option1 = document.createElement("option");
    option1.value = book.id;
    option1.textContent = safeText(book.title);
    els.loreChapterBookSelect.appendChild(option1);

    const option2 = option1.cloneNode(true);
    els.lorePronunciationBookSelect.appendChild(option2);
  });

  els.loreChapterBookSelect.disabled = !books.length;
  if (chapterCurrent && books.some(item => item.id === chapterCurrent)) els.loreChapterBookSelect.value = chapterCurrent;
  if (pronunciationCurrent && books.some(item => item.id === pronunciationCurrent)) els.lorePronunciationBookSelect.value = pronunciationCurrent;
}

function resetLoreBookForm() {
  els.loreBookForm.reset();
  els.loreBookEditId.value = "";
  els.loreBookFormTitle.textContent = "Novo Livro";
  els.loreBookSaveBtn.textContent = "CRIAR LIVRO";
  els.loreBookCancelBtn.classList.add("hidden");
  els.loreBookVisibleInput.checked = true;
  els.loreBookStatusSelect.value = "CONCLUÍDA";
  els.loreBookMessage.textContent = "";
  renderLoreAdminOptions();
}

function resetLoreChapterForm() {
  els.loreChapterForm.reset();
  els.loreChapterEditId.value = "";
  els.loreChapterFormTitle.textContent = "Novo Capítulo";
  els.loreChapterSaveBtn.textContent = "GUARDAR CAPÍTULO";
  els.loreChapterCancelBtn.classList.add("hidden");
  els.loreChapterOrderInput.value = String(Math.max(1, state.loreChapters.length + 1));
  els.loreChapterMessage.textContent = "";
  renderLoreAdminOptions();
}

function resetLorePronunciationForm() {
  els.lorePronunciationForm.reset();
  els.lorePronunciationEditId.value = "";
  els.lorePronunciationSaveBtn.textContent = "ADICIONAR PRONÚNCIA";
  els.lorePronunciationCancelBtn.classList.add("hidden");
  els.lorePronunciationMessage.textContent = "";
  renderLoreAdminOptions();
}

function editLoreBook(book) {
  renderLoreAdminOptions();
  els.loreBookEditId.value = book.id;
  els.loreBookCampaignSelect.value = book.campaignId || "";
  els.loreBookTitleInput.value = book.title || "";
  els.loreBookSubtitleInput.value = book.subtitle || "";
  els.loreBookCoverInput.value = book.coverUrl || "";
  els.loreBookSummaryInput.value = book.summary || "";
  els.loreBookStatusSelect.value = book.status || "CONCLUÍDA";
  els.loreBookVisibleInput.checked = book.visible !== false;
  els.loreBookFormTitle.textContent = "Editar Livro";
  els.loreBookSaveBtn.textContent = "GUARDAR LIVRO";
  els.loreBookCancelBtn.classList.remove("hidden");
}

function editLoreChapter(chapter) {
  renderLoreAdminOptions();
  els.loreChapterEditId.value = chapter.id;
  els.loreChapterBookSelect.value = chapter.bookId || "";
  els.loreChapterOrderInput.value = String(chapter.order || 1);
  els.loreChapterTitleInput.value = chapter.title || "";
  els.loreChapterSubtitleInput.value = chapter.subtitle || "";
  els.loreChapterContentInput.value = chapter.content || "";
  els.loreChapterFormTitle.textContent = "Editar Capítulo";
  els.loreChapterSaveBtn.textContent = "GUARDAR ALTERAÇÕES";
  els.loreChapterCancelBtn.classList.remove("hidden");
}

function editLorePronunciation(item) {
  renderLoreAdminOptions();
  els.lorePronunciationEditId.value = item.id;
  els.lorePronunciationBookSelect.value = item.bookId || "";
  els.lorePronunciationWrittenInput.value = item.written || "";
  els.lorePronunciationSpokenInput.value = item.spoken || "";
  els.lorePronunciationSaveBtn.textContent = "GUARDAR PRONÚNCIA";
  els.lorePronunciationCancelBtn.classList.remove("hidden");
}

async function deleteLoreBook(book) {
  if (!isAdmin() || !confirm(`Eliminar o livro "${safeText(book.title)}" e todos os capítulos/pronúncias associados?`)) return;
  const refs = [doc(db, "loreBooks", book.id)];
  state.loreChapters.filter(item => item.bookId === book.id).forEach(item => refs.push(doc(db, "loreChapters", item.id)));
  state.lorePronunciations.filter(item => item.bookId === book.id).forEach(item => refs.push(doc(db, "lorePronunciations", item.id)));
  try {
    await commitDeletes(refs);
    showToast("LORE // LIVRO ELIMINADO.");
  } catch (error) {
    console.error("[FEATHER] Erro ao eliminar livro:", error);
    showToast("ERRO // Não foi possível eliminar o livro.");
  }
}

async function deleteLoreChapter(chapter) {
  if (!isAdmin() || !confirm(`Eliminar o capítulo "${safeText(chapter.title)}"?`)) return;
  try {
    await commitDeletes([doc(db, "loreChapters", chapter.id)]);
    showToast("LORE // CAPÍTULO ELIMINADO.");
  } catch (error) {
    console.error("[FEATHER] Erro ao eliminar capítulo:", error);
  }
}

async function deleteLorePronunciation(item) {
  if (!isAdmin() || !confirm(`Eliminar a pronúncia ${safeText(item.written)} → ${safeText(item.spoken)}?`)) return;
  try {
    await commitDeletes([doc(db, "lorePronunciations", item.id)]);
    showToast("LORE // PRONÚNCIA ELIMINADA.");
  } catch (error) {
    console.error("[FEATHER] Erro ao eliminar pronúncia:", error);
  }
}

function loreAdminRow(title, meta, onEdit, onDelete) {
  const row = document.createElement("div");
  row.className = "lore-admin-row";
  const copy = document.createElement("div");
  copy.className = "lore-admin-row-copy";
  const strong = document.createElement("strong");
  strong.textContent = title;
  const small = document.createElement("small");
  small.textContent = meta;
  copy.append(strong, small);

  const actions = document.createElement("div");
  actions.className = "people-manage-actions";
  const edit = document.createElement("button");
  edit.type = "button";
  edit.className = "edit";
  edit.textContent = "EDITAR";
  edit.addEventListener("click", onEdit);
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "delete";
  remove.textContent = "ELIMINAR";
  remove.addEventListener("click", onDelete);
  actions.append(edit, remove);
  row.append(copy, actions);
  return row;
}

function renderLoreManagement() {
  if (!isAdmin() || !els.loreManagePanel) return;
  renderLoreAdminOptions();

  els.loreBookManageList.innerHTML = "";
  [...state.loreBooks]
    .sort((a, b) => (a.title || "").localeCompare(b.title || "", "pt"))
    .forEach(book => {
      const campaign = loreCampaign(book);
      els.loreBookManageList.appendChild(loreAdminRow(
        safeText(book.title),
        `${safeText(campaign?.code, "—")} // ${safeText(book.status, "CONCLUÍDA")} // ${book.visible === false ? "OCULTO" : "VISÍVEL"}`,
        () => editLoreBook(book),
        () => deleteLoreBook(book)
      ));
    });
  if (!state.loreBooks.length) els.loreBookManageList.innerHTML = '<div class="people-empty-inline">Nenhum livro criado.</div>';

  els.loreChapterManageList.innerHTML = "";
  [...state.loreChapters]
    .sort((a, b) => (loreBookById(a.bookId)?.title || "").localeCompare(loreBookById(b.bookId)?.title || "", "pt") || Number(a.order || 0) - Number(b.order || 0))
    .forEach(chapter => {
      const book = loreBookById(chapter.bookId);
      els.loreChapterManageList.appendChild(loreAdminRow(
        `${String(chapter.order || "—").padStart(2, "0")} — ${safeText(chapter.title)}`,
        `${safeText(book?.title, "LIVRO DESCONHECIDO")} // ${loreParagraphs(chapter).length} PARÁGRAFOS`,
        () => editLoreChapter(chapter),
        () => deleteLoreChapter(chapter)
      ));
    });
  if (!state.loreChapters.length) els.loreChapterManageList.innerHTML = '<div class="people-empty-inline">Nenhum capítulo criado.</div>';

  els.lorePronunciationList.innerHTML = "";
  [...state.lorePronunciations]
    .sort((a, b) => (a.written || "").localeCompare(b.written || "", "pt"))
    .forEach(item => {
      const book = item.bookId ? loreBookById(item.bookId) : null;
      els.lorePronunciationList.appendChild(loreAdminRow(
        `${safeText(item.written)} → ${safeText(item.spoken)}`,
        item.bookId ? safeText(book?.title, "LIVRO") : "GLOBAL // TODOS OS LIVROS",
        () => editLorePronunciation(item),
        () => deleteLorePronunciation(item)
      ));
    });
  if (!state.lorePronunciations.length) els.lorePronunciationList.innerHTML = '<div class="people-empty-inline">Nenhuma pronúncia personalizada.</div>';
}


/* =========================================================
   MP AWARDS
   ========================================================= */

const AWARD_STATUS_LABELS = {
  hidden: "OCULTO",
  nominees: "NOMEADOS REVELADOS",
  voting: "VOTAÇÃO ABERTA",
  closed: "VOTAÇÃO ENCERRADA",
  results: "RESULTADOS"
};

function awardStatusLabel(status) {
  return AWARD_STATUS_LABELS[status] || "OCULTO";
}

function sortedAwardYears({ includeHidden = false } = {}) {
  return [...state.awardYears]
    .filter(year => includeHidden || year.public === true)
    .sort((a, b) => Number(b.year || 0) - Number(a.year || 0));
}

function awardYearById(id) {
  return state.awardYears.find(item => item.id === id) || null;
}

function awardCategoryById(id) {
  return state.awardCategories.find(item => item.id === id) || null;
}

function awardNomineeById(id) {
  return state.awardNominees.find(item => item.id === id) || null;
}

function awardCategoriesForYear(yearId) {
  return state.awardCategories
    .filter(item => item.yearId === yearId)
    .sort((a, b) =>
      Number(a.order || 0) - Number(b.order || 0) ||
      (a.name || "").localeCompare(b.name || "", "pt")
    );
}

function awardNomineesForCategory(categoryId) {
  return state.awardNominees
    .filter(item => item.categoryId === categoryId)
    .sort((a, b) =>
      Number(a.order || 0) - Number(b.order || 0) ||
      (a.name || "").localeCompare(b.name || "", "pt")
    );
}

function awardVotesForCategory(categoryId) {
  return state.awardVotes.filter(item => item.categoryId === categoryId);
}

function awardCategoryVoteMode(category) {
  return category?.voteMode === "manual"
    ? "manual"
    : "automatic";
}

function awardStoredManualVotes(nominee) {
  return Math.max(
    0,
    Math.floor(Number(nominee?.manualVotes || 0))
  );
}

function awardStoredFinalVotes(nominee) {
  return Math.max(
    0,
    Math.floor(Number(nominee?.finalVotes || 0))
  );
}

function awardAutomaticVoteCount(nomineeId) {
  return state.awardVotes.filter(
    vote => vote.nomineeId === nomineeId
  ).length;
}

function awardNomineeVoteCount(category, nominee) {
  if (awardCategoryVoteMode(category) === "manual") {
    return awardStoredManualVotes(nominee);
  }

  if (isAdmin()) {
    return awardAutomaticVoteCount(nominee.id);
  }

  return awardStoredFinalVotes(nominee);
}

function awardCategoryHasVoteData(category, nominees = null) {
  const items = nominees || awardNomineesForCategory(category.id);

  if (awardCategoryVoteMode(category) === "manual") {
    return items.some(
      nominee => nominee.manualVotes !== undefined
    );
  }

  if (isAdmin()) {
    return awardVotesForCategory(category.id).length > 0 ||
      items.some(nominee => nominee.finalVotes !== undefined);
  }

  return items.some(
    nominee => nominee.finalVotes !== undefined
  );
}

function awardCategoryVoteTotal(category, nominees = null) {
  const items = nominees || awardNomineesForCategory(category.id);

  return items.reduce(
    (total, nominee) =>
      total + awardNomineeVoteCount(category, nominee),
    0
  );
}

function awardVotePercentage(votes, total) {
  if (!total) return 0;
  return (Number(votes || 0) / total) * 100;
}

function formatAwardVotePercentage(value) {
  return new Intl.NumberFormat(
    "pt-PT",
    {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1
    }
  ).format(Number(value || 0));
}

function awardVoteCountLabel(votes) {
  const count = Math.max(0, Math.floor(Number(votes || 0)));
  return `${count} ${count === 1 ? "VOTO" : "VOTOS"}`;
}

function awardPublicRankedNominees(year, category, nominees) {
  const items = [...(nominees || [])];

  const shouldRank =
    year?.status === "results" &&
    category?.revealed === true &&
    awardCategoryHasVoteData(category, items);

  if (!shouldRank) {
    return items;
  }

  return items.sort((a, b) => {
    const voteDifference =
      awardNomineeVoteCount(category, b) -
      awardNomineeVoteCount(category, a);

    if (voteDifference !== 0) {
      return voteDifference;
    }

    const orderDifference =
      Number(a.order || 0) -
      Number(b.order || 0);

    if (orderDifference !== 0) {
      return orderDifference;
    }

    return safeText(a.name).localeCompare(
      safeText(b.name),
      "pt"
    );
  });
}


async function snapshotAutomaticAwardVotesForCategory(category) {
  if (
    !isAdmin() ||
    !category ||
    awardCategoryVoteMode(category) !== "automatic"
  ) {
    return;
  }

  const nominees = awardNomineesForCategory(category.id);
  if (!nominees.length) return;

  for (let i = 0; i < nominees.length; i += 350) {
    const batch = writeBatch(db);

    for (const nominee of nominees.slice(i, i + 350)) {
      batch.update(
        doc(db, "awardNominees", nominee.id),
        {
          finalVotes: awardAutomaticVoteCount(nominee.id),
          finalVotesUpdatedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          updatedBy: state.user.uid
        }
      );
    }

    await batch.commit();
  }
}

async function snapshotAutomaticAwardVotesForYear(yearId) {
  if (!isAdmin() || !yearId) return;

  const categories = awardCategoriesForYear(yearId)
    .filter(category =>
      awardCategoryVoteMode(category) === "automatic"
    );

  for (const category of categories) {
    await snapshotAutomaticAwardVotesForCategory(category);
  }
}

async function saveManualAwardVotes(nominee, value) {
  if (!isAdmin() || !nominee) return;

  const category = awardCategoryById(nominee.categoryId);

  if (
    !category ||
    awardCategoryVoteMode(category) !== "manual"
  ) {
    showToast("MP AWARDS // ESTA CATEGORIA USA VOTOS AUTOMÁTICOS.");
    return;
  }

  const votes = Math.max(
    0,
    Math.floor(Number(value || 0))
  );

  try {
    await updateDoc(
      doc(db, "awardNominees", nominee.id),
      {
        manualVotes: votes,
        updatedAt: serverTimestamp(),
        updatedBy: state.user.uid
      }
    );

    showToast(
      `${safeText(nominee.name)} // ${awardVoteCountLabel(votes)} GUARDADOS.`
    );
  } catch (error) {
    console.error("[FEATHER] Erro ao guardar votos manuais:", error);
    showToast("MP AWARDS // NÃO FOI POSSÍVEL GUARDAR OS VOTOS.");
  }
}

function syncAwardNomineeManualVotesField() {
  if (
    !els.awardNomineeManualVotesField ||
    !els.awardNomineeCategorySelect
  ) {
    return;
  }

  const category = awardCategoryById(
    els.awardNomineeCategorySelect.value
  );

  const manual =
    awardCategoryVoteMode(category) === "manual";

  els.awardNomineeManualVotesField.classList.toggle(
    "hidden",
    !manual
  );
}


function ownAwardVote(categoryId) {
  if (!state.user) return null;

  return state.awardVotes.find(
    item =>
      item.categoryId === categoryId &&
      item.userId === state.user.uid
  ) || null;
}

function canVoteAwards() {
  return Boolean(state.user && isApproved());
}

function ensureAwardsYearSelection() {
  const years = sortedAwardYears({ includeHidden: isAdmin() });

  if (!years.length) {
    state.selectedAwardsYearId = null;
    return null;
  }

  const current = years.find(
    item => item.id === state.selectedAwardsYearId
  );

  if (!current) {
    state.selectedAwardsYearId = years[0].id;
  }

  return awardYearById(state.selectedAwardsYearId);
}

function renderAwardsYearNav() {
  if (!els.awardsYearNav) return;

  const years = sortedAwardYears({ includeHidden: isAdmin() });
  els.awardsYearNav.innerHTML = "";

  for (const year of years) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "awards-year-chip";
    button.classList.toggle(
      "active",
      year.id === state.selectedAwardsYearId
    );

    const yearText = document.createElement("strong");
    yearText.textContent = String(year.year || "—");

    const status = document.createElement("span");
    status.textContent = year.public
      ? awardStatusLabel(year.status)
      : "OCULTO // ADMIN";

    button.append(yearText, status);

    button.addEventListener("click", () => {
      state.selectedAwardsYearId = year.id;
      renderAwardsView();
    });

    els.awardsYearNav.appendChild(button);
  }
}

function awardStatusNotice(year) {
  if (!year) return "";

  if (year.status === "nominees") {
    return "OS NOMEADOS ESTÃO REVELADOS // A VOTAÇÃO AINDA NÃO ABRIU.";
  }

  if (year.status === "voting") {
    if (!state.user) {
      return "VOTAÇÃO ABERTA // IDENTIFICA-TE PARA REGISTAR OS TEUS VOTOS.";
    }

    if (!isApproved()) {
      return "VOTAÇÃO ABERTA // A TUA CONTA AINDA NÃO TEM ACESSO APROVADO.";
    }

    return "VOTAÇÃO ABERTA // 1 VOTO POR CATEGORIA. PODES ALTERAR O VOTO ATÉ AO ENCERRAMENTO.";
  }

  if (year.status === "closed") {
    return "VOTAÇÃO ENCERRADA // OS VENCEDORES CONTINUAM CLASSIFICADOS.";
  }

  if (year.status === "results") {
    return "RESULTADOS // OS VENCEDORES SÃO REVELADOS CATEGORIA A CATEGORIA.";
  }

  if (year.status === "hidden" && isAdmin()) {
    return "PREVIEW DE ADMIN // ESTA EDIÇÃO AINDA ESTÁ OCULTA DO PÚBLICO.";
  }

  return "";
}


function awardNomineeText(nominee) {
  const name = safeText(nominee?.name, "Nomeado");
  const subtitle = String(nominee?.subtitle || "").trim();

  return subtitle
    ? `${name} — ${subtitle}`
    : name;
}

function buildAwardsCopyText(year, mode = "auto") {
  if (!year) return "";

  const categories = awardCategoriesForYear(year.id);
  const dateText = safeText(year.ceremonyDate, "10 DEZEMBRO");

  let resolvedMode = mode;

  if (mode === "auto") {
    resolvedMode = year.status === "results"
      ? "results"
      : "nominees";
  }

  const lines = [
    `MP AWARDS ${year.year || "—"}`,
    `${dateText}${String(dateText).includes(String(year.year || "")) ? "" : ` ${year.year || ""}`}`.trim()
  ];

  if (resolvedMode === "nominees") {
    lines.push("", "NOMEADOS");
  } else if (resolvedMode === "results") {
    lines.push("", "RESULTADOS");
  }

  for (const category of categories) {
    const nominees = awardNomineesForCategory(category.id);

    lines.push("", safeText(category.name, "Categoria"));

    if (!nominees.length) {
      lines.push("• SEM NOMEADOS");
      continue;
    }

    const winner =
      resolvedMode === "results" && category.winnerNomineeId
        ? awardNomineeById(category.winnerNomineeId)
        : null;

    const showVoteCounts =
      resolvedMode === "results" &&
      category.revealed === true &&
      awardCategoryHasVoteData(category, nominees);

    const voteTotal = showVoteCounts
      ? awardCategoryVoteTotal(category, nominees)
      : 0;

    const voteSuffix = nominee => {
      if (!showVoteCounts) return "";

      const votes = awardNomineeVoteCount(
        category,
        nominee
      );

      const percentage =
        awardVotePercentage(votes, voteTotal);

      return ` — ${awardVoteCountLabel(votes)} (${formatAwardVotePercentage(percentage)}%)`;
    };

    if (resolvedMode === "results") {
      if (winner) {
        lines.push(
          `🏆 ${awardNomineeText(winner)}${voteSuffix(winner)}`
        );
      } else {
        lines.push("VENCEDOR: A AGUARDAR REVELAÇÃO");
      }
    }

    for (const nominee of nominees) {
      if (
        resolvedMode === "results" &&
        winner &&
        nominee.id === winner.id
      ) {
        continue;
      }

      lines.push(
        `• ${awardNomineeText(nominee)}${voteSuffix(nominee)}`
      );
    }
  }

  if (mode === "auto") {
    if (year.status === "voting") {
      lines.push("", "VOTAÇÃO EM CURSO");
    } else if (year.status === "closed") {
      lines.push("", "VOTAÇÃO ENCERRADA");
    } else if (year.status === "nominees") {
      lines.push("", "NOMEADOS REVELADOS");
    } else if (year.status === "hidden") {
      lines.push("", "EDIÇÃO AINDA OCULTA");
    }
  }

  return lines.join("\n").trim();
}

async function copyTextToClipboard(text) {
  const value = String(text || "");

  if (!value) {
    throw new Error("Nada para copiar.");
  }

  if (
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function" &&
    window.isSecureContext
  ) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  textarea.style.pointerEvents = "none";
  textarea.style.left = "-9999px";

  document.body.appendChild(textarea);
  textarea.select();
  textarea.setSelectionRange(0, textarea.value.length);

  const success = document.execCommand("copy");
  textarea.remove();

  if (!success) {
    throw new Error("O navegador bloqueou a cópia.");
  }
}

async function copyAwardsYearText(year, mode = "auto") {
  if (!year) return;

  const categories = awardCategoriesForYear(year.id);

  if (!categories.length) {
    showToast(`MP AWARDS ${year.year} // NÃO HÁ CATEGORIAS PARA COPIAR.`);
    return;
  }

  try {
    const text = buildAwardsCopyText(year, mode);
    await copyTextToClipboard(text);

    const label =
      mode === "results"
        ? "RESULTADOS"
        : mode === "nominees"
          ? "NOMEADOS"
          : "EDIÇÃO";

    showToast(`✓ MP AWARDS ${year.year} // ${label} COPIADOS.`);
  } catch (error) {
    console.error("[FEATHER] Erro ao copiar MP Awards:", error);
    showToast("MP AWARDS // NÃO FOI POSSÍVEL COPIAR O TEXTO.");
  }
}

function createAwardNomineeCard(year, category, nominee, rank = null) {
  const card = document.createElement("article");
  card.className = "award-nominee-card";

  const isWinner =
    year.status === "results" &&
    category.revealed === true &&
    category.winnerNomineeId === nominee.id;

  if (isWinner) {
    card.classList.add("winner", "award-winner-reveal");
  }

  if (
    rank !== null &&
    year.status === "results" &&
    category.revealed === true
  ) {
    const ranking = document.createElement("div");
    ranking.className = "award-nominee-rank";
    ranking.textContent = `${rank}.`;
    ranking.setAttribute(
      "aria-label",
      `${rank}.º lugar`
    );
    card.appendChild(ranking);
  }

  const imageUrl = safeHttpUrl(nominee.imageUrl);
  if (imageUrl) {
    const art = document.createElement("div");
    art.className = "award-nominee-art";

    const img = document.createElement("img");
    img.src = imageUrl;
    img.alt = safeText(nominee.name, "Nomeado");

    art.appendChild(img);
    card.appendChild(art);
  }

  const body = document.createElement("div");
  body.className = "award-nominee-body";

  if (isWinner) {
    const crown = document.createElement("span");
    crown.className = "award-winner-label";
    crown.textContent = "🏆 VENCEDOR";
    body.appendChild(crown);
  }

  const name = document.createElement("strong");
  name.textContent = safeText(nominee.name, "Nomeado");
  body.appendChild(name);

  if (String(nominee.subtitle || "").trim()) {
    const subtitle = document.createElement("small");
    subtitle.textContent = nominee.subtitle;
    body.appendChild(subtitle);
  }

  if (
    year.status === "results" &&
    category.revealed === true &&
    awardCategoryHasVoteData(
      category,
      awardNomineesForCategory(category.id)
    )
  ) {
    const nominees =
      awardNomineesForCategory(category.id);

    const total =
      awardCategoryVoteTotal(category, nominees);

    const votes =
      awardNomineeVoteCount(category, nominee);

    const percentage =
      awardVotePercentage(votes, total);

    const result = document.createElement("div");
    result.className = "award-result-votes";

    const copy = document.createElement("div");

    const voteText = document.createElement("strong");
    voteText.textContent = awardVoteCountLabel(votes);

    const percentText = document.createElement("span");
    percentText.textContent =
      `${formatAwardVotePercentage(percentage)}%`;

    copy.append(voteText, percentText);

    const bar = document.createElement("div");
    bar.className = "award-result-vote-bar";

    const fill = document.createElement("i");
    fill.style.width =
      `${Math.min(100, Math.max(0, percentage))}%`;

    bar.appendChild(fill);
    result.append(copy, bar);
    body.appendChild(result);
  }

  if (year.status === "voting") {
    const vote = ownAwardVote(category.id);
    const voteButton = document.createElement("button");
    voteButton.type = "button";
    voteButton.className = "award-vote-btn";

    const selected = vote?.nomineeId === nominee.id;
    voteButton.classList.toggle("selected", selected);

    if (!state.user) {
      voteButton.textContent = "IDENTIFICAR PARA VOTAR";
    } else if (!isApproved()) {
      voteButton.textContent = "ACESSO À VOTAÇÃO PENDENTE";
      voteButton.disabled = true;
    } else {
      voteButton.textContent = selected ? "✓ TEU VOTO" : "VOTAR";
    }

    voteButton.addEventListener("click", () => {
      if (!state.user) {
        openModal(els.authModal);
        return;
      }

      submitAwardVote(year, category, nominee);
    });

    body.appendChild(voteButton);
  }

  card.appendChild(body);
  return card;
}

function renderAwardsCategory(year, category) {
  const section = document.createElement("section");
  section.className = "award-category-card";

  const head = document.createElement("div");
  head.className = "award-category-head";

  const copy = document.createElement("div");
  const eyebrow = document.createElement("span");
  eyebrow.className = "eyebrow";
  eyebrow.textContent = `MP AWARDS ${year.year}`;

  const title = document.createElement("h3");
  title.textContent = safeText(category.name, "Categoria");

  copy.append(eyebrow, title);

  const nominees = awardNomineesForCategory(category.id);
  const displayNominees =
    awardPublicRankedNominees(
      year,
      category,
      nominees
    );

  const count = document.createElement("span");
  count.className = "award-category-count";

  const showVoteTotal =
    year.status === "results" &&
    category.revealed === true &&
    awardCategoryHasVoteData(category, nominees);

  count.textContent = showVoteTotal
    ? `${nominees.length} ${nominees.length === 1 ? "NOMEADO" : "NOMEADOS"} // ${awardVoteCountLabel(awardCategoryVoteTotal(category, nominees))}`
    : `${nominees.length} ${nominees.length === 1 ? "NOMEADO" : "NOMEADOS"}`;

  head.append(copy, count);
  section.appendChild(head);

  if (
    year.status === "results" &&
    category.revealed !== true
  ) {
    const classified = document.createElement("div");
    classified.className = "award-classified-result";
    classified.innerHTML = `
      <span>VENCEDOR</span>
      <strong>████████████████</strong>
      <small>A AGUARDAR REVELAÇÃO</small>`;
    section.appendChild(classified);
  }

  const grid = document.createElement("div");
  grid.className = "award-nominee-grid";

  const showRanking =
    year.status === "results" &&
    category.revealed === true &&
    awardCategoryHasVoteData(
      category,
      displayNominees
    );

  displayNominees.forEach((nominee, index) => {
    grid.appendChild(
      createAwardNomineeCard(
        year,
        category,
        nominee,
        showRanking ? index + 1 : null
      )
    );
  });

  if (!displayNominees.length) {
    grid.innerHTML =
      `<div class="people-empty-inline">Ainda sem nomeados nesta categoria.</div>`;
  }

  section.appendChild(grid);
  return section;
}

function renderAwardsView() {
  if (!els.awardsView) return;

  const years = sortedAwardYears({ includeHidden: isAdmin() });

  els.awardsEmpty.classList.toggle("hidden", years.length > 0);
  els.awardsExperience.classList.toggle("hidden", years.length === 0);

  if (!years.length) return;

  const year = ensureAwardsYearSelection();
  if (!year) return;

  renderAwardsYearNav();

  els.awardsYearState.textContent =
    year.public ? awardStatusLabel(year.status) : "OCULTO // ADMIN";

  els.awardsYearState.dataset.status = year.status || "hidden";
  els.awardsYearTitle.textContent = `MP AWARDS ${year.year || "—"}`;

  const dateText = safeText(year.ceremonyDate, "10 DEZEMBRO");
  els.awardsYearDate.textContent =
    `${dateText}${String(dateText).includes(String(year.year)) ? "" : ` ${year.year || ""}`}`.trim();

  const categories = awardCategoriesForYear(year.id);
  const nomineeCount = categories.reduce(
    (sum, category) =>
      sum + awardNomineesForCategory(category.id).length,
    0
  );

  els.awardsCategoryCount.textContent = categories.length;
  els.awardsNomineeCount.textContent = nomineeCount;

  if (els.awardsCopyEditionBtn) {
    els.awardsCopyEditionBtn.disabled = categories.length === 0;
    els.awardsCopyEditionBtn.dataset.yearId = year.id;
    els.awardsCopyEditionBtn.textContent =
      year.status === "results"
        ? "COPIAR ESTA EDIÇÃO"
        : "COPIAR NOMEADOS";
  }

  const notice = awardStatusNotice(year);
  els.awardsStatusNotice.textContent = notice;
  els.awardsStatusNotice.classList.toggle("hidden", !notice);

  els.awardsCategoryGrid.innerHTML = "";

  for (const category of categories) {
    els.awardsCategoryGrid.appendChild(
      renderAwardsCategory(year, category)
    );
  }

  if (!categories.length) {
    els.awardsCategoryGrid.innerHTML =
      `<div class="awards-empty compact"><span>SEM CATEGORIAS</span><p>Esta edição ainda não tem categorias publicadas.</p></div>`;
  }
}

async function submitAwardVote(year, category, nominee) {
  if (!state.user) {
    openModal(els.authModal);
    return;
  }

  if (!isApproved()) {
    showToast("MP AWARDS // A tua conta ainda não está aprovada para votar.");
    return;
  }

  if (year.status !== "voting") {
    showToast("MP AWARDS // A votação não está aberta.");
    return;
  }

  try {
    const voteId = `${category.id}_${state.user.uid}`;

    await setDoc(
      doc(db, "awardVotes", voteId),
      {
        yearId: year.id,
        categoryId: category.id,
        nomineeId: nominee.id,
        userId: state.user.uid,
        updatedAt: serverTimestamp()
      }
    );

    showToast(`MP AWARDS // VOTO REGISTADO EM ${safeText(category.name)}.`);
  } catch (error) {
    console.error("[FEATHER] Erro ao votar MP Awards:", error);
    showToast("MP AWARDS // Não foi possível registar o voto.");
  }
}

function clearAwardsDataListeners() {
  for (const unsubscribe of state.awardsDataUnsubscribes || []) {
    try { unsubscribe?.(); } catch {}
  }

  state.awardsDataUnsubscribes = [];
}

function startAwardsDataListeners() {
  clearAwardsDataListeners();

  const admin = isAdmin();

  const yearsSource = admin
    ? collection(db, "awardYears")
    : query(collection(db, "awardYears"), where("public", "==", true));

  const categoriesSource = admin
    ? collection(db, "awardCategories")
    : query(collection(db, "awardCategories"), where("public", "==", true));

  const nomineesSource = admin
    ? collection(db, "awardNominees")
    : query(collection(db, "awardNominees"), where("public", "==", true));

  state.awardsDataUnsubscribes.push(
    onSnapshot(
      yearsSource,
      snapshot => {
        state.awardYears = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
        ensureAwardsYearSelection();
        renderAwardsView();
        renderAwardsManagement();
      },
      error => console.error("[FEATHER] Erro ao ler edições MP Awards:", error)
    )
  );

  state.awardsDataUnsubscribes.push(
    onSnapshot(
      categoriesSource,
      snapshot => {
        state.awardCategories = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
        renderAwardsView();
        renderAwardsManagement();
        renderAwardAdminOptions();
      },
      error => console.error("[FEATHER] Erro ao ler categorias MP Awards:", error)
    )
  );

  state.awardsDataUnsubscribes.push(
    onSnapshot(
      nomineesSource,
      snapshot => {
        state.awardNominees = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
        renderAwardsView();
        renderAwardsManagement();
      },
      error => console.error("[FEATHER] Erro ao ler nomeados MP Awards:", error)
    )
  );
}

function startAwardVotesListener() {
  if (state.awardVotesUnsubscribe) {
    state.awardVotesUnsubscribe();
    state.awardVotesUnsubscribe = null;
  }

  state.awardVotes = [];

  if (!state.user) {
    renderAwardsView();
    renderAwardsManagement();
    return;
  }

  const source = isAdmin()
    ? collection(db, "awardVotes")
    : query(
        collection(db, "awardVotes"),
        where("userId", "==", state.user.uid)
      );

  state.awardVotesUnsubscribe = onSnapshot(
    source,
    snapshot => {
      state.awardVotes = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
      renderAwardsView();
      renderAwardsManagement();
    },
    error => {
      console.error("[FEATHER] Erro ao ler votos MP Awards:", error);
      state.awardVotes = [];
    }
  );
}

function renderAwardAdminOptions() {
  if (!isAdmin()) return;

  const years = sortedAwardYears({ includeHidden: true });
  const currentYear = els.awardCategoryYearSelect?.value || "";

  if (els.awardCategoryYearSelect) {
    els.awardCategoryYearSelect.innerHTML = "";

    for (const year of years) {
      const option = document.createElement("option");
      option.value = year.id;
      option.textContent = `${year.year} // ${awardStatusLabel(year.status)}`;
      els.awardCategoryYearSelect.appendChild(option);
    }

    if (years.some(year => year.id === currentYear)) {
      els.awardCategoryYearSelect.value = currentYear;
    }
  }

  const currentCategory = els.awardNomineeCategorySelect?.value || "";

  if (els.awardNomineeCategorySelect) {
    els.awardNomineeCategorySelect.innerHTML = "";

    const categories = [...state.awardCategories].sort((a, b) => {
      const ya = Number(awardYearById(a.yearId)?.year || 0);
      const yb = Number(awardYearById(b.yearId)?.year || 0);
      return yb - ya || Number(a.order || 0) - Number(b.order || 0);
    });

    for (const category of categories) {
      const year = awardYearById(category.yearId);
      if (!year) continue;

      const option = document.createElement("option");
      option.value = category.id;
      option.textContent = `${year.year} // ${safeText(category.name)}`;
      els.awardNomineeCategorySelect.appendChild(option);
    }

    if (categories.some(category => category.id === currentCategory)) {
      els.awardNomineeCategorySelect.value = currentCategory;
    }
  }

  const disabled = !years.length;
  els.awardCategorySaveBtn.disabled = disabled;
  els.awardNomineeSaveBtn.disabled = !state.awardCategories.length;
}

function resetAwardYearForm() {
  els.awardYearForm.reset();
  els.awardYearEditId.value = "";
  els.awardYearStatus.value = "hidden";
  els.awardYearDateInput.value = "10 DEZEMBRO";
  els.awardYearFormTitle.textContent = "Nova Edição";
  els.awardYearSaveBtn.textContent = "CRIAR EDIÇÃO";
  els.awardYearCancelBtn.classList.add("hidden");
  els.awardYearMessage.textContent = "";
}

function resetAwardCategoryForm() {
  els.awardCategoryForm.reset();
  els.awardCategoryEditId.value = "";
  els.awardCategoryOrderInput.value = "0";
  els.awardCategoryVoteMode.value = "automatic";
  els.awardCategoryFormTitle.textContent = "Nova Categoria";
  els.awardCategorySaveBtn.textContent = "CRIAR CATEGORIA";
  els.awardCategoryCancelBtn.classList.add("hidden");
  els.awardCategoryMessage.textContent = "";
  renderAwardAdminOptions();
}

function resetAwardNomineeForm() {
  els.awardNomineeForm.reset();
  els.awardNomineeEditId.value = "";
  els.awardNomineeOrderInput.value = "0";
  els.awardNomineeManualVotesInput.value = "0";
  els.awardNomineeFormTitle.textContent = "Novo Nomeado";
  els.awardNomineeSaveBtn.textContent = "ADICIONAR NOMEADO";
  els.awardNomineeCancelBtn.classList.add("hidden");
  els.awardNomineeMessage.textContent = "";
  renderAwardAdminOptions();
  syncAwardNomineeManualVotesField();
}

async function syncAwardYearPublicState(yearId, publicValue) {
  const refs = [
    ...state.awardCategories
      .filter(item => item.yearId === yearId)
      .map(item => doc(db, "awardCategories", item.id)),
    ...state.awardNominees
      .filter(item => item.yearId === yearId)
      .map(item => doc(db, "awardNominees", item.id))
  ];

  for (let i = 0; i < refs.length; i += 350) {
    const batch = writeBatch(db);

    for (const ref of refs.slice(i, i + 350)) {
      batch.update(ref, { public: publicValue });
    }

    await batch.commit();
  }
}

function editAwardYear(year) {
  els.awardYearEditId.value = year.id;
  els.awardYearInput.value = year.year || "";
  els.awardYearStatus.value = year.status || "hidden";
  els.awardYearDateInput.value = year.ceremonyDate || "10 DEZEMBRO";
  els.awardYearFormTitle.textContent = `Editar MP Awards ${year.year}`;
  els.awardYearSaveBtn.textContent = "GUARDAR EDIÇÃO";
  els.awardYearCancelBtn.classList.remove("hidden");
  els.awardYearMessage.textContent = "";
}

function editAwardCategory(category) {
  renderAwardAdminOptions();
  els.awardCategoryEditId.value = category.id;
  els.awardCategoryYearSelect.value = category.yearId || "";
  els.awardCategoryNameInput.value = category.name || "";
  els.awardCategoryOrderInput.value = Number(category.order || 0);
  els.awardCategoryVoteMode.value =
    awardCategoryVoteMode(category);
  els.awardCategoryFormTitle.textContent = "Editar Categoria";
  els.awardCategorySaveBtn.textContent = "GUARDAR CATEGORIA";
  els.awardCategoryCancelBtn.classList.remove("hidden");
  els.awardCategoryMessage.textContent = "";
}

function editAwardNominee(nominee) {
  renderAwardAdminOptions();
  els.awardNomineeEditId.value = nominee.id;
  els.awardNomineeCategorySelect.value = nominee.categoryId || "";
  els.awardNomineeNameInput.value = nominee.name || "";
  els.awardNomineeSubtitleInput.value = nominee.subtitle || "";
  els.awardNomineeImageInput.value = nominee.imageUrl || "";
  els.awardNomineeOrderInput.value = Number(nominee.order || 0);
  els.awardNomineeManualVotesInput.value =
    awardStoredManualVotes(nominee);
  syncAwardNomineeManualVotesField();
  els.awardNomineeFormTitle.textContent = "Editar Nomeado";
  els.awardNomineeSaveBtn.textContent = "GUARDAR NOMEADO";
  els.awardNomineeCancelBtn.classList.remove("hidden");
  els.awardNomineeMessage.textContent = "";
}

async function deleteAwardYear(year) {
  if (!isAdmin()) return;

  const confirmed = confirm(
    `Eliminar MP Awards ${year.year}?\n\nIsto elimina categorias, nomeados e votos desta edição.`
  );

  if (!confirmed) return;

  const categories = state.awardCategories.filter(item => item.yearId === year.id);
  const categoryIds = new Set(categories.map(item => item.id));

  const refs = [
    ...state.awardVotes
      .filter(item => item.yearId === year.id || categoryIds.has(item.categoryId))
      .map(item => doc(db, "awardVotes", item.id)),
    ...state.awardNominees
      .filter(item => item.yearId === year.id || categoryIds.has(item.categoryId))
      .map(item => doc(db, "awardNominees", item.id)),
    ...categories.map(item => doc(db, "awardCategories", item.id)),
    doc(db, "awardYears", year.id)
  ];

  try {
    await commitDeletes(refs);
    if (state.selectedAwardsYearId === year.id) {
      state.selectedAwardsYearId = null;
    }

    if (state.adminAwardsYearId === year.id) {
      state.adminAwardsYearId = null;
      state.adminAwardsCategoryId = null;
    }

    showToast(`MP AWARDS ${year.year} ELIMINADO.`);
  } catch (error) {
    console.error("[FEATHER] Erro ao eliminar edição MP Awards:", error);
    showToast("ERRO // Não foi possível eliminar a edição.");
  }
}

async function deleteAwardCategory(category) {
  if (!isAdmin()) return;
  if (!confirm(`Eliminar a categoria "${safeText(category.name)}"?`)) return;

  const refs = [
    ...state.awardVotes
      .filter(item => item.categoryId === category.id)
      .map(item => doc(db, "awardVotes", item.id)),
    ...state.awardNominees
      .filter(item => item.categoryId === category.id)
      .map(item => doc(db, "awardNominees", item.id)),
    doc(db, "awardCategories", category.id)
  ];

  try {
    await commitDeletes(refs);

    if (state.adminAwardsCategoryId === category.id) {
      state.adminAwardsCategoryId = null;
    }

    showToast("CATEGORIA ELIMINADA.");
  } catch (error) {
    console.error("[FEATHER] Erro ao eliminar categoria MP Awards:", error);
    showToast("ERRO // Não foi possível eliminar a categoria.");
  }
}

async function deleteAwardNominee(nominee) {
  if (!isAdmin()) return;
  if (!confirm(`Eliminar "${safeText(nominee.name)}" dos nomeados?`)) return;

  const category = awardCategoryById(nominee.categoryId);

  const refs = [
    ...state.awardVotes
      .filter(item => item.nomineeId === nominee.id)
      .map(item => doc(db, "awardVotes", item.id)),
    doc(db, "awardNominees", nominee.id)
  ];

  try {
    await commitDeletes(refs);

    if (category?.winnerNomineeId === nominee.id) {
      await updateDoc(
        doc(db, "awardCategories", category.id),
        {
          winnerNomineeId: "",
          revealed: false,
          updatedAt: serverTimestamp(),
          updatedBy: state.user.uid
        }
      );
    }

    showToast("NOMEADO ELIMINADO.");
  } catch (error) {
    console.error("[FEATHER] Erro ao eliminar nomeado MP Awards:", error);
    showToast("ERRO // Não foi possível eliminar o nomeado.");
  }
}

async function revealAwardWinner(category, nomineeId) {
  if (!isAdmin()) return;

  const nominee = awardNomineeById(nomineeId);
  if (!nominee || nominee.categoryId !== category.id) {
    showToast("MP AWARDS // Seleciona um nomeado válido.");
    return;
  }

  try {
    if (awardCategoryVoteMode(category) === "automatic") {
      await snapshotAutomaticAwardVotesForCategory(
        category
      );
    }

    await updateDoc(
      doc(db, "awardCategories", category.id),
      {
        winnerNomineeId: nominee.id,
        revealed: true,
        updatedAt: serverTimestamp(),
        updatedBy: state.user.uid
      }
    );

    showToast(`🏆 ${safeText(nominee.name)} REVELADO COMO VENCEDOR.`);
  } catch (error) {
    console.error("[FEATHER] Erro ao revelar vencedor:", error);
    showToast("ERRO // Não foi possível revelar o vencedor.");
  }
}

async function hideAwardWinner(category) {
  if (!isAdmin()) return;

  try {
    await updateDoc(
      doc(db, "awardCategories", category.id),
      {
        winnerNomineeId: "",
        revealed: false,
        updatedAt: serverTimestamp(),
        updatedBy: state.user.uid
      }
    );

    showToast("VENCEDOR VOLTOU A FICAR CLASSIFICADO.");
  } catch (error) {
    console.error("[FEATHER] Erro ao ocultar vencedor:", error);
  }
}


function ensureAdminAwardsSelection() {
  const years = sortedAwardYears({ includeHidden: true });

  if (!years.length) {
    state.adminAwardsYearId = null;
    state.adminAwardsCategoryId = null;
    return { year: null, category: null };
  }

  let year = awardYearById(state.adminAwardsYearId);

  if (!year) {
    year = years[0];
    state.adminAwardsYearId = year.id;
  }

  const categories = awardCategoriesForYear(year.id);

  let category = awardCategoryById(state.adminAwardsCategoryId);

  if (!category || category.yearId !== year.id) {
    category = categories[0] || null;
    state.adminAwardsCategoryId = category?.id || null;
  }

  return { year, category };
}

function openAwardsEditorDialog(type, entity = null) {
  if (!isAdmin()) return;

  renderAwardAdminOptions();

  els.awardYearForm.classList.add("hidden");
  els.awardCategoryForm.classList.add("hidden");
  els.awardNomineeForm.classList.add("hidden");

  if (type === "year") {
    if (entity) {
      editAwardYear(entity);
      els.awardsEditorOverlayTitle.textContent =
        `Editar MP Awards ${entity.year}`;
    } else {
      resetAwardYearForm();
      els.awardsEditorOverlayTitle.textContent =
        "Nova Edição MP Awards";
    }

    els.awardYearForm.classList.remove("hidden");
  }

  if (type === "category") {
    if (entity) {
      editAwardCategory(entity);
      els.awardsEditorOverlayTitle.textContent =
        "Editar Categoria";
    } else {
      resetAwardCategoryForm();

      if (state.adminAwardsYearId) {
        els.awardCategoryYearSelect.value =
          state.adminAwardsYearId;
      }

      els.awardsEditorOverlayTitle.textContent =
        "Nova Categoria";
    }

    els.awardCategoryForm.classList.remove("hidden");
  }

  if (type === "nominee") {
    if (entity) {
      editAwardNominee(entity);
      els.awardsEditorOverlayTitle.textContent =
        "Editar Nomeado";
    } else {
      resetAwardNomineeForm();

      if (state.adminAwardsCategoryId) {
        els.awardNomineeCategorySelect.value =
          state.adminAwardsCategoryId;
      }

      els.awardsEditorOverlayTitle.textContent =
        "Novo Nomeado";
    }

    els.awardNomineeForm.classList.remove("hidden");
    syncAwardNomineeManualVotesField();
  }

  els.awardsEditorOverlay.classList.remove("hidden");
  els.awardsEditorOverlay.setAttribute("aria-hidden", "false");
}

function closeAwardsEditorDialog() {
  els.awardsEditorOverlay.classList.add("hidden");
  els.awardsEditorOverlay.setAttribute("aria-hidden", "true");

  els.awardYearForm.classList.add("hidden");
  els.awardCategoryForm.classList.add("hidden");
  els.awardNomineeForm.classList.add("hidden");
}

function renderAwardsEditorWinner(year, category, nominees) {
  els.awardsEditorWinnerArea.innerHTML = "";

  if (year.status !== "results" || !nominees.length) {
    els.awardsEditorWinnerArea.classList.add("hidden");
    return;
  }

  els.awardsEditorWinnerArea.classList.remove("hidden");

  const copy = document.createElement("div");
  copy.className = "awards-editor-winner-copy";

  const label = document.createElement("span");
  label.className = "eyebrow";
  label.textContent = category.revealed
    ? "VENCEDOR REVELADO"
    : "RESULTADOS // VENCEDOR";

  const currentWinner =
    awardNomineeById(category.winnerNomineeId);

  const title = document.createElement("strong");
  title.textContent = currentWinner
    ? `🏆 ${safeText(currentWinner.name)}`
    : "Ainda não revelado";

  copy.append(label, title);

  const controls = document.createElement("div");
  controls.className = "awards-editor-winner-controls";

  const select = document.createElement("select");

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "SELECIONAR VENCEDOR";
  select.appendChild(placeholder);

  for (const nominee of nominees) {
    const option = document.createElement("option");
    option.value = nominee.id;
    option.textContent = safeText(nominee.name);
    option.selected =
      category.winnerNomineeId === nominee.id;

    select.appendChild(option);
  }

  const revealButton = document.createElement("button");
  revealButton.type = "button";
  revealButton.className = "btn";
  revealButton.textContent =
    category.revealed
      ? "ALTERAR VENCEDOR"
      : "REVELAR VENCEDOR";

  revealButton.addEventListener("click", () => {
    revealAwardWinner(category, select.value);
  });

  controls.append(select, revealButton);

  if (category.revealed) {
    const hideButton = document.createElement("button");
    hideButton.type = "button";
    hideButton.className = "btn ghost";
    hideButton.textContent = "OCULTAR";

    hideButton.addEventListener("click", () => {
      hideAwardWinner(category);
    });

    controls.appendChild(hideButton);
  }

  els.awardsEditorWinnerArea.append(copy, controls);
}

function renderAwardsManagement() {
  if (!isAdmin() || !els.awardsManageList) return;

  renderAwardAdminOptions();

  const years = sortedAwardYears({ includeHidden: true });
  const { year, category } = ensureAdminAwardsSelection();

  els.awardsManageList.innerHTML = "";

  if (!years.length) {
    els.awardsManageList.innerHTML =
      `<div class="people-empty-inline">Ainda não existem edições.</div>`;

    els.awardsEditorEmpty.classList.remove("hidden");
    els.awardsEditorContent.classList.add("hidden");
    return;
  }

  for (const item of years) {
    const categories = awardCategoriesForYear(item.id);
    const nomineeCount = categories.reduce(
      (total, categoryItem) =>
        total + awardNomineesForCategory(categoryItem.id).length,
      0
    );

    const button = document.createElement("button");
    button.type = "button";
    button.className = "awards-editor-year-item";

    if (item.id === year.id) {
      button.classList.add("active");
    }

    const status = document.createElement("span");
    status.textContent = awardStatusLabel(item.status);

    const title = document.createElement("strong");
    title.textContent = `MP AWARDS ${item.year}`;

    const meta = document.createElement("small");
    meta.textContent =
      `${categories.length} CATEGORIAS // ${nomineeCount} NOMEADOS`;

    button.append(status, title, meta);

    button.addEventListener("click", () => {
      state.adminAwardsYearId = item.id;
      state.adminAwardsCategoryId = null;
      renderAwardsManagement();
    });

    els.awardsManageList.appendChild(button);
  }

  els.awardsEditorEmpty.classList.add("hidden");
  els.awardsEditorContent.classList.remove("hidden");

  const categories = awardCategoriesForYear(year.id);
  const nomineeCount = categories.reduce(
    (total, categoryItem) =>
      total + awardNomineesForCategory(categoryItem.id).length,
    0
  );

  const voteCount = categories.reduce(
    (total, categoryItem) =>
      total + awardCategoryVoteTotal(categoryItem),
    0
  );

  const winnerCount = categories.filter(
    categoryItem =>
      categoryItem.revealed &&
      categoryItem.winnerNomineeId
  ).length;

  els.awardsEditorYearState.textContent =
    awardStatusLabel(year.status);

  els.awardsEditorYearTitle.textContent =
    `MP AWARDS ${year.year}`;

  els.awardsEditorYearDate.textContent =
    safeText(year.ceremonyDate, "10 DEZEMBRO");

  els.awardsEditorCategoryCount.textContent =
    categories.length;

  els.awardsEditorNomineeCount.textContent =
    nomineeCount;

  els.awardsEditorVoteCount.textContent =
    voteCount;

  els.awardsEditorWinnerCount.textContent =
    winnerCount;

  els.awardsEditorCategoryList.innerHTML = "";

  if (!categories.length) {
    els.awardsEditorCategoryList.innerHTML =
      `<div class="awards-editor-pane-empty">Sem categorias nesta edição.</div>`;
  }

  for (const categoryItem of categories) {
    const nominees =
      awardNomineesForCategory(categoryItem.id);

    const votes =
      awardCategoryVoteTotal(
        categoryItem,
        nominees
      );

    const button = document.createElement("button");
    button.type = "button";
    button.className = "awards-editor-category-item";

    if (category?.id === categoryItem.id) {
      button.classList.add("active");
    }

    const order = document.createElement("span");
    order.textContent =
      String(Number(categoryItem.order || 0))
        .padStart(2, "0");

    const copy = document.createElement("div");

    const name = document.createElement("strong");
    name.textContent =
      safeText(categoryItem.name);

    const meta = document.createElement("small");
    meta.textContent =
      `${nominees.length} NOMEADOS // ${awardVoteCountLabel(votes)} // ${awardCategoryVoteMode(categoryItem) === "manual" ? "MANUAL" : "AUTOMÁTICO"}`;

    copy.append(name, meta);

    const status = document.createElement("em");

    if (categoryItem.revealed) {
      status.textContent = "🏆";
      status.title = "Vencedor revelado";
    } else {
      status.textContent = "›";
    }

    button.append(order, copy, status);

    button.addEventListener("click", () => {
      state.adminAwardsCategoryId =
        categoryItem.id;

      renderAwardsManagement();
    });

    els.awardsEditorCategoryList.appendChild(button);
  }

  if (!category) {
    els.awardsEditorCategoryEmpty.classList.remove("hidden");
    els.awardsEditorCategoryDetail.classList.add("hidden");
    return;
  }

  els.awardsEditorCategoryEmpty.classList.add("hidden");
  els.awardsEditorCategoryDetail.classList.remove("hidden");

  const nominees =
    awardNomineesForCategory(category.id);

  const categoryVoteTotal =
    awardCategoryVoteTotal(category, nominees);

  els.awardsEditorCategoryTitle.textContent =
    safeText(category.name);

  els.awardsEditorCategoryMeta.textContent =
    `${nominees.length} NOMEADOS // ${awardVoteCountLabel(categoryVoteTotal)} // ${awardCategoryVoteMode(category) === "manual" ? "CONTAGEM MANUAL" : "CONTAGEM AUTOMÁTICA"} // ORDEM ${Number(category.order || 0)}`;

  renderAwardsEditorWinner(
    year,
    category,
    nominees
  );

  els.awardsEditorNomineeList.innerHTML = "";

  if (!nominees.length) {
    els.awardsEditorNomineeList.innerHTML =
      `<div class="awards-editor-pane-empty">Ainda não existem nomeados nesta categoria.</div>`;
  }

  for (const nominee of nominees) {
    const votes =
      awardNomineeVoteCount(category, nominee);

    const percentage =
      awardVotePercentage(
        votes,
        categoryVoteTotal
      );

    const row = document.createElement("article");
    row.className = "awards-editor-nominee-row";

    if (
      category.revealed &&
      category.winnerNomineeId === nominee.id
    ) {
      row.classList.add("winner");
    }

    const index = document.createElement("span");
    index.className = "awards-editor-nominee-order";
    index.textContent =
      String(Number(nominee.order || 0)).padStart(2, "0");

    const copy = document.createElement("div");
    copy.className = "awards-editor-nominee-copy";

    const name = document.createElement("strong");
    name.textContent =
      safeText(nominee.name);

    const meta = document.createElement("small");
    meta.textContent =
      `${safeText(nominee.subtitle, "SEM SUBTÍTULO")} // ${awardVoteCountLabel(votes)} // ${formatAwardVotePercentage(percentage)}%`;

    copy.append(name, meta);

    const voteControl = document.createElement("div");

    if (awardCategoryVoteMode(category) === "manual") {
      voteControl.className =
        "awards-editor-manual-votes";

      const label = document.createElement("span");
      label.textContent = "VOTOS";

      const input = document.createElement("input");
      input.type = "number";
      input.min = "0";
      input.step = "1";
      input.value = String(
        awardStoredManualVotes(nominee)
      );
      input.setAttribute(
        "aria-label",
        `Votos de ${safeText(nominee.name)}`
      );

      const save = document.createElement("button");
      save.type = "button";
      save.textContent = "GUARDAR";

      save.addEventListener("click", () => {
        saveManualAwardVotes(
          nominee,
          input.value
        );
      });

      input.addEventListener("keydown", event => {
        if (event.key === "Enter") {
          event.preventDefault();
          save.click();
        }
      });

      voteControl.append(label, input, save);
    } else {
      voteControl.className =
        "awards-editor-auto-votes";

      const label = document.createElement("span");
      label.textContent = "AUTOMÁTICO";

      const value = document.createElement("strong");
      value.textContent = String(votes);

      voteControl.append(label, value);
    }

    const actions = document.createElement("div");
    actions.className = "people-manage-actions";

    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "edit";
    edit.textContent = "EDITAR";

    edit.addEventListener("click", () => {
      openAwardsEditorDialog(
        "nominee",
        nominee
      );
    });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete";
    remove.textContent = "REMOVER";

    remove.addEventListener("click", () => {
      deleteAwardNominee(nominee);
    });

    actions.append(edit, remove);
    row.append(index, copy, voteControl, actions);

    els.awardsEditorNomineeList.appendChild(row);
  }
}

/* =========================================================
   FEATHER LOFI // SPOTIFY WEB PLAYBACK SDK + PKCE
   ========================================================= */

const SPOTIFY_TOKEN_KEY = "feather_spotify_token_v1";
const SPOTIFY_PKCE_VERIFIER_KEY = "feather_spotify_pkce_verifier";
const SPOTIFY_OAUTH_STATE_KEY = "feather_spotify_oauth_state";
const SPOTIFY_RETURN_VIEW_KEY = "feather_spotify_return_view";

function spotifyClientConfigured() {
  const id = String(spotifyConfig?.clientId || "").trim();
  return Boolean(id && !id.includes("COLOCA_AQUI"));
}

function normalizeSpotifyUrl(value, expectedType = "") {
  const raw = safeHttpUrl(value);
  if (!raw) return "";

  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (host !== "open.spotify.com") return "";

    const parts = url.pathname.split("/").filter(Boolean);
    if (expectedType && parts[0] !== expectedType) return "";
    return url.href;
  } catch {
    return "";
  }
}

function spotifyEntityId(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";

  if (raw.startsWith("spotify:")) {
    return raw.split(":").pop() || "";
  }

  try {
    return new URL(raw).pathname.split("/").filter(Boolean).pop() || "";
  } catch {
    return "";
  }
}

function spotifyPlaylistUri(value) {
  const id = spotifyEntityId(value);
  return id ? `spotify:playlist:${id}` : "";
}

function sortedLofiPlaylists() {
  return [...state.lofiPlaylists].sort((a, b) => {
    const ca = state.campaigns.find(c => c.id === a.campaignId);
    const cb = state.campaigns.find(c => c.id === b.campaignId);
    const cc = (ca?.title || "").localeCompare(cb?.title || "", "pt");
    return cc || (a.name || "").localeCompare(b.name || "", "pt");
  });
}

function selectedLofiPlaylist() {
  return state.lofiPlaylists.find(item => item.id === state.selectedLofiPlaylistId) || null;
}

function ensureLofiSelection() {
  const items = sortedLofiPlaylists();
  if (!items.length) {
    state.selectedLofiPlaylistId = null;
    return null;
  }

  if (!items.some(item => item.id === state.selectedLofiPlaylistId)) {
    state.selectedLofiPlaylistId = items[0].id;
  }
  return selectedLofiPlaylist();
}

function lofiCampaign(item) {
  return state.campaigns.find(campaign => campaign.id === item?.campaignId) || null;
}

function lofiArtwork(item) {
  const campaign = lofiCampaign(item);
  return safeHttpUrl(item?.coverUrl) || safeHttpUrl(campaign?.coverUrl) || "";
}

function lofiBackground(item) {
  const campaign = lofiCampaign(item);
  return safeHttpUrl(item?.backgroundUrl) || safeHttpUrl(item?.coverUrl) || safeHttpUrl(campaign?.coverUrl) || "";
}

function randomBase64Url(bytes = 64) {
  const values = new Uint8Array(bytes);
  crypto.getRandomValues(values);
  return btoa(String.fromCharCode(...values))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

async function sha256Base64Url(value) {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function readSpotifyToken() {
  try {
    return JSON.parse(localStorage.getItem(SPOTIFY_TOKEN_KEY) || "null");
  } catch {
    return null;
  }
}

function saveSpotifyToken(tokenData) {
  const current = readSpotifyToken() || {};
  const expiresIn = Number(tokenData.expires_in || 3600);
  const data = {
    access_token: tokenData.access_token,
    refresh_token: tokenData.refresh_token || current.refresh_token || "",
    token_type: tokenData.token_type || "Bearer",
    scope: tokenData.scope || current.scope || "",
    expires_at: Date.now() + expiresIn * 1000 - 30000
  };
  localStorage.setItem(SPOTIFY_TOKEN_KEY, JSON.stringify(data));
  return data;
}

function clearSpotifyToken() {
  localStorage.removeItem(SPOTIFY_TOKEN_KEY);
  sessionStorage.removeItem(SPOTIFY_PKCE_VERIFIER_KEY);
  sessionStorage.removeItem(SPOTIFY_OAUTH_STATE_KEY);
}

async function spotifyRefreshToken(refreshToken) {
  if (!spotifyClientConfigured() || !refreshToken) return null;

  const body = new URLSearchParams({
    client_id: spotifyConfig.clientId,
    grant_type: "refresh_token",
    refresh_token: refreshToken
  });

  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {"Content-Type": "application/x-www-form-urlencoded"},
    body
  });

  if (!response.ok) {
    clearSpotifyToken();
    throw new Error("Não foi possível renovar a sessão Spotify.");
  }

  return saveSpotifyToken(await response.json());
}

async function spotifyGetAccessToken() {
  let token = readSpotifyToken();
  if (!token) return "";

  if (Number(token.expires_at || 0) <= Date.now()) {
    token = await spotifyRefreshToken(token.refresh_token);
  }

  return token?.access_token || "";
}

async function spotifyLogin() {
  if (!spotifyClientConfigured()) {
    showToast("SPOTIFY // CONFIGURA O CLIENT ID PRIMEIRO.");
    return;
  }

  const verifier = randomBase64Url(64);
  const challenge = await sha256Base64Url(verifier);
  const oauthState = randomBase64Url(24);

  sessionStorage.setItem(SPOTIFY_PKCE_VERIFIER_KEY, verifier);
  sessionStorage.setItem(SPOTIFY_OAUTH_STATE_KEY, oauthState);
  sessionStorage.setItem(SPOTIFY_RETURN_VIEW_KEY, "lofi");

  const params = new URLSearchParams({
    client_id: spotifyConfig.clientId,
    response_type: "code",
    redirect_uri: spotifyConfig.redirectUri,
    code_challenge_method: "S256",
    code_challenge: challenge,
    state: oauthState,
    scope: (spotifyConfig.scopes || []).join(" ")
  });

  location.href = `https://accounts.spotify.com/authorize?${params.toString()}`;
}

async function handleSpotifyOAuthCallback() {
  const params = new URLSearchParams(location.search);
  const code = params.get("code");
  const error = params.get("error");

  if (!code && !error) return false;

  const cleanUrl = new URL(location.href);
  cleanUrl.searchParams.delete("code");
  cleanUrl.searchParams.delete("state");
  cleanUrl.searchParams.delete("error");

  if (error) {
    history.replaceState({}, "", cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
    showToast(`SPOTIFY // ${error.toUpperCase()}`);
    return true;
  }

  const expectedState = sessionStorage.getItem(SPOTIFY_OAUTH_STATE_KEY) || "";
  const returnedState = params.get("state") || "";
  const verifier = sessionStorage.getItem(SPOTIFY_PKCE_VERIFIER_KEY) || "";

  if (!verifier || !expectedState || expectedState !== returnedState) {
    history.replaceState({}, "", cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
    clearSpotifyToken();
    showToast("SPOTIFY // FALHA DE SEGURANÇA NO LOGIN.");
    return true;
  }

  try {
    const body = new URLSearchParams({
      client_id: spotifyConfig.clientId,
      grant_type: "authorization_code",
      code,
      redirect_uri: spotifyConfig.redirectUri,
      code_verifier: verifier
    });

    const response = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {"Content-Type": "application/x-www-form-urlencoded"},
      body
    });

    if (!response.ok) {
      throw new Error("Token Spotify recusado.");
    }

    saveSpotifyToken(await response.json());
    sessionStorage.removeItem(SPOTIFY_PKCE_VERIFIER_KEY);
    sessionStorage.removeItem(SPOTIFY_OAUTH_STATE_KEY);

    history.replaceState({}, "", cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
    showToast("SPOTIFY // CONTA LIGADA.");
    return true;
  } catch (error) {
    console.error("[FEATHER] Spotify OAuth:", error);
    clearSpotifyToken();
    history.replaceState({}, "", cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
    showToast("SPOTIFY // NÃO FOI POSSÍVEL CONCLUIR O LOGIN.");
    return true;
  }
}

async function spotifyApi(path, {method = "GET", body = null, query = null} = {}) {
  const token = await spotifyGetAccessToken();
  if (!token) throw new Error("SPOTIFY_LOGIN_REQUIRED");

  const url = new URL(`https://api.spotify.com/v1${path}`);
  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });
  }

  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? {"Content-Type": "application/json"} : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });

  if (response.status === 204) return null;

  if (response.status === 401) {
    const current = readSpotifyToken();
    if (current?.refresh_token) {
      await spotifyRefreshToken(current.refresh_token);
    }
    throw new Error("SPOTIFY_RETRY");
  }

  if (!response.ok) {
    let message = `Spotify API ${response.status}`;
    try {
      const data = await response.json();
      message = data?.error?.message || message;
    } catch {}
    throw new Error(message);
  }

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

async function spotifyApiRetry(path, options = {}) {
  try {
    return await spotifyApi(path, options);
  } catch (error) {
    if (error.message === "SPOTIFY_RETRY") {
      return await spotifyApi(path, options);
    }
    throw error;
  }
}

function loadSpotifyWebPlaybackSdk() {
  if (window.Spotify?.Player) return Promise.resolve(window.Spotify);
  if (window.__featherSpotifySdkPromise) return window.__featherSpotifySdkPromise;

  window.__featherSpotifySdkPromise = new Promise((resolve, reject) => {
    window.onSpotifyWebPlaybackSDKReady = () => resolve(window.Spotify);

    const script = document.createElement("script");
    script.src = "https://sdk.scdn.co/spotify-player.js";
    script.async = true;
    script.onerror = () => reject(new Error("Não foi possível carregar o Spotify Web Playback SDK."));
    document.head.appendChild(script);
  });

  return window.__featherSpotifySdkPromise;
}

async function spotifyLoadAccount() {
  if (!readSpotifyToken()) {
    state.spotifyAccount = null;
    return;
  }

  try {
    state.spotifyAccount = await spotifyApiRetry("/me");
  } catch (error) {
    console.warn("[FEATHER] Spotify /me:", error);
    state.spotifyAccount = null;
  }
}

function updateSpotifyAuthUi() {
  const token = readSpotifyToken();
  const connected = Boolean(token);

  els.spotifyLoginBtn.classList.toggle("hidden", connected);
  els.spotifyLogoutBtn.classList.toggle("hidden", !connected);

  if (!spotifyClientConfigured()) {
    els.spotifyConnectTitle.textContent = "SPOTIFY AINDA NÃO CONFIGURADO";
    els.spotifyConnectText.textContent = "Abre spotify-config.js e coloca o Client ID da tua app Spotify.";
    els.spotifyLoginBtn.classList.remove("hidden");
    els.spotifyLoginBtn.disabled = true;
    els.spotifyAccountLabel.textContent = "CLIENT ID EM FALTA";
    return;
  }

  els.spotifyLoginBtn.disabled = false;

  if (!connected) {
    els.spotifyConnectTitle.textContent = "LIGA A TUA CONTA SPOTIFY";
    els.spotifyConnectText.textContent = "É necessário Spotify Premium. O login usa OAuth PKCE e não guarda a tua palavra-passe.";
    els.spotifyAccountLabel.textContent = "SPOTIFY NÃO LIGADO";
  } else {
    const name = state.spotifyAccount?.display_name || state.spotifyAccount?.email || "SPOTIFY PREMIUM";
    els.spotifyConnectTitle.textContent = state.spotifyDeviceId ? "SPOTIFY LIGADO" : "A PREPARAR O PLAYER...";
    els.spotifyConnectText.textContent = state.spotifyDeviceId
      ? "Feather Lofi está disponível como dispositivo Spotify Connect neste browser."
      : "A ligar o Web Playback SDK...";
    els.spotifyAccountLabel.textContent = String(name).toUpperCase();
  }
}

function setSpotifyControlsEnabled(enabled) {
  [els.lofiPrevBtn, els.lofiPlayBtn, els.lofiNextBtn, els.lofiRandomBtn, els.lofiLoopBtn, els.lofiMuteBtn, els.lofiVolumeSlider]
    .forEach(element => {
      if (element) element.disabled = !enabled;
    });
}

function updateLofiVolumeUi() {
  const percent = Math.round(Math.max(0, Math.min(1, state.spotifyVolume)) * 100);
  els.lofiVolumeSlider.value = String(percent);
  els.lofiVolumeValue.textContent = `${percent}%`;
  els.lofiVolumeIcon.src = percent === 0 ? "./lofi-icons/mute.svg" : "./lofi-icons/volume.svg";
}

function renderLofiPlaybackState() {
  if (!els.lofiPlayBtn) return;

  els.lofiPlayIcon.src = state.lofiPlaying ? "./lofi-icons/pause.svg" : "./lofi-icons/play.svg";
  els.lofiPlayBtn.classList.toggle("playing", state.lofiPlaying);
  els.lofiPlayBtn.title = state.lofiPlaying ? "Pausar" : "Reproduzir";
  els.lofiPlayBtn.setAttribute("aria-label", els.lofiPlayBtn.title);
  els.lofiRandomBtn.classList.toggle("active", state.spotifyShuffle);
  els.lofiLoopBtn.classList.toggle("active", state.spotifyRepeat !== "off");
  els.lofiNavBars.classList.toggle("playing", state.lofiPlaying);

  els.lofiModeLabel.textContent = state.spotifyRepeat === "track"
    ? "LOOP TRACK"
    : state.spotifyShuffle
      ? "SHUFFLE MODE"
      : "SPOTIFY CONNECT";

  updateLofiVolumeUi();
}

function renderSpotifyTrackState(playerState) {
  state.spotifyCurrentState = playerState || null;
  state.lofiPlaying = Boolean(playerState && !playerState.paused);

  const current = playerState?.track_window?.current_track || null;
  if (current) {
    els.lofiTrackTitle.textContent = current.name || "Faixa sem título";
    els.lofiTrackArtist.textContent = (current.artists || []).map(a => a.name).join(" • ") || "Spotify";
  } else {
    els.lofiTrackTitle.textContent = "Nenhuma música";
    els.lofiTrackArtist.textContent = readSpotifyToken()
      ? "Carrega em Play para iniciar a estação."
      : "Liga o Spotify e carrega em Play.";
  }

  renderLofiPlaybackState();
}

async function initSpotifyPlayer() {
  if (!spotifyClientConfigured() || !readSpotifyToken()) {
    state.spotifyConnected = false;
    state.spotifyDeviceId = "";
    setSpotifyControlsEnabled(false);
    updateSpotifyAuthUi();
    return;
  }

  if (state.spotifyPlayer) {
    updateSpotifyAuthUi();
    return;
  }

  try {
    await spotifyLoadAccount();
    const Spotify = await loadSpotifyWebPlaybackSdk();

    const player = new Spotify.Player({
      name: "Feather Lofi",
      getOAuthToken: async callback => {
        try {
          callback(await spotifyGetAccessToken());
        } catch {
          callback("");
        }
      },
      volume: state.spotifyVolume,
      enableMediaSession: true
    });

    player.addListener("ready", async ({device_id}) => {
      state.spotifyDeviceId = device_id;
      state.spotifyConnected = true;
      els.lofiSpotifyStatus.textContent = "ONLINE";

      try {
        const volume = await player.getVolume();
        if (Number.isFinite(volume)) state.spotifyVolume = volume;
      } catch {}

      setSpotifyControlsEnabled(true);
      updateSpotifyAuthUi();
      renderLofiPlaybackState();
    });

    player.addListener("not_ready", () => {
      state.spotifyConnected = false;
      els.lofiSpotifyStatus.textContent = "OFFLINE";
      setSpotifyControlsEnabled(false);
      updateSpotifyAuthUi();
    });

    player.addListener("player_state_changed", playerState => {
      renderSpotifyTrackState(playerState);
    });

    player.addListener("initialization_error", ({message}) => {
      console.error("[FEATHER] Spotify initialization:", message);
      els.lofiSpotifyStatus.textContent = "ERRO";
      showToast("SPOTIFY // ERRO AO INICIAR O PLAYER.");
    });

    player.addListener("authentication_error", ({message}) => {
      console.error("[FEATHER] Spotify auth:", message);
      clearSpotifyToken();
      els.lofiSpotifyStatus.textContent = "LOGIN EXPIRADO";
      state.spotifyConnected = false;
      updateSpotifyAuthUi();
      setSpotifyControlsEnabled(false);
    });

    player.addListener("account_error", ({message}) => {
      console.error("[FEATHER] Spotify account:", message);
      els.lofiSpotifyStatus.textContent = "PREMIUM NECESSÁRIO";
      showToast("SPOTIFY // ESTA CONTA PRECISA DE PREMIUM.");
    });

    player.addListener("autoplay_failed", () => {
      console.warn("[FEATHER] Spotify autoplay bloqueado pelo browser.");
      els.lofiSpotifyStatus.textContent = "CLICA PLAY NOVAMENTE";
      showToast("SPOTIFY // O BROWSER BLOQUEOU O PRIMEIRO PLAY. CLICA PLAY OUTRA VEZ.");
    });

    player.addListener("playback_error", ({message}) => {
      console.error("[FEATHER] Spotify playback:", message);
      els.lofiSpotifyStatus.textContent = "ERRO DE PLAYBACK";
      showToast(`SPOTIFY // PLAYBACK ERROR${message ? `: ${message}` : ""}`);
    });

    state.spotifyPlayer = player;
    const success = await player.connect();
    if (!success) throw new Error("Spotify Player connect() falhou.");
  } catch (error) {
    console.error("[FEATHER] Spotify Player:", error);
    state.spotifyConnected = false;
    els.lofiSpotifyStatus.textContent = "ERRO";
    setSpotifyControlsEnabled(false);
    updateSpotifyAuthUi();
  }
}

function spotifySleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function spotifyWaitForDevice(deviceId, {attempts = 18, delay = 450} = {}) {
  let lastDevices = [];

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const result = await spotifyApiRetry("/me/player/devices");
      const devices = Array.isArray(result?.devices) ? result.devices : [];
      lastDevices = devices;

      // 1) Melhor caso: o ID devolvido pelo SDK coincide com o Spotify Connect.
      let device = devices.find(item => item.id === deviceId);
      if (device) return device;

      // 2) O SDK pode reconectar e o Spotify Connect devolver o mesmo player
      // com um ID diferente. Nesse caso, encontramos pelo nome e adotamos
      // imediatamente o ID que a Web API considera válido.
      const featherCandidates = devices.filter(item =>
        String(item?.name || "").trim().toLowerCase() === "feather lofi" &&
        item?.is_restricted !== true
      );

      device =
        featherCandidates.find(item => item.is_active === true) ||
        featherCandidates[0] ||
        null;

      if (device?.id) {
        if (device.id !== state.spotifyDeviceId) {
          console.info(
            "[FEATHER] Spotify Connect devolveu um ID diferente para Feather Lofi.",
            {sdkDeviceId: state.spotifyDeviceId, connectDeviceId: device.id}
          );
        }

        state.spotifyDeviceId = device.id;
        return device;
      }

      // Diagnóstico útil sem expor tokens.
      if (attempt === 0 || attempt === attempts - 1) {
        console.info(
          "[FEATHER] Devices Spotify Connect visíveis:",
          devices.map(item => ({
            name: item.name,
            id: item.id,
            active: item.is_active,
            restricted: item.is_restricted,
            type: item.type
          }))
        );
      }
    } catch (error) {
      console.warn("[FEATHER] Spotify device check:", error);
    }

    await spotifySleep(delay);
  }

  console.warn(
    "[FEATHER] Feather Lofi não apareceu em /me/player/devices.",
    lastDevices.map(item => item?.name || "SEM NOME")
  );

  return null;
}

async function spotifyWaitUntilActive(deviceId, {attempts = 14, delay = 350} = {}) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const playback = await spotifyApiRetry("/me/player");
      if (playback?.device?.id === deviceId && playback.device.is_active !== false) {
        return true;
      }
    } catch (error) {
      console.warn("[FEATHER] Spotify active-device check:", error);
    }

    await spotifySleep(delay);
  }

  return false;
}

async function spotifyPrepareFeatherDevice() {
  if (!state.spotifyPlayer || !state.spotifyDeviceId) return false;

  // O Web Playback SDK pode emitir `ready` alguns instantes antes de o mesmo
  // device aparecer na Web API. Esperamos explicitamente essa sincronização.
  els.lofiSpotifyStatus.textContent = "A REGISTAR DEVICE...";

  let device = await spotifyWaitForDevice(state.spotifyDeviceId);

  if (!device) {
    // Uma segunda tentativa de connect costuma resolver devices que ficaram
    // prontos no SDK mas ainda não chegaram ao Spotify Connect Web API.
    try {
      await state.spotifyPlayer.connect();
    } catch {}

    device = await spotifyWaitForDevice(
      state.spotifyDeviceId,
      {attempts: 10, delay: 450}
    );
  }

  if (!device) {
    throw new Error("O FEATHER LOFI NÃO APARECEU NA LISTA DE DEVICES DO SPOTIFY CONNECT.");
  }

  if (device.is_restricted) {
    throw new Error("O SPOTIFY MARCOU ESTE DEVICE COMO RESTRITO.");
  }

  // Usa sempre o ID confirmado pelo endpoint /me/player/devices. Ele pode ser
  // diferente do ID que o SDK entregou no evento ready após uma reconexão.
  if (device.id) {
    state.spotifyDeviceId = device.id;
  }

  // Tornamos primeiro o Feather Lofi no device ativo. Só enviamos o próximo
  // comando depois de confirmar via /me/player que a transferência terminou.
  els.lofiSpotifyStatus.textContent = "A ATIVAR DEVICE...";

  await spotifyApiRetry("/me/player", {
    method: "PUT",
    body: {
      device_ids: [state.spotifyDeviceId],
      play: false
    }
  });

  const active = await spotifyWaitUntilActive(state.spotifyDeviceId);

  if (!active) {
    throw new Error("NÃO FOI POSSÍVEL ATIVAR O DEVICE FEATHER.");
  }

  return true;
}

async function spotifyStartSelectedPlaylist() {
  const item = selectedLofiPlaylist();
  const contextUri = spotifyPlaylistUri(item?.spotifyUrl);

  if (!contextUri) {
    showToast("SPOTIFY // LINK DA PLAYLIST INVÁLIDO.");
    return false;
  }

  if (!state.spotifyDeviceId || !state.spotifyPlayer) {
    showToast("SPOTIFY // O DEVICE FEATHER AINDA NÃO ESTÁ PRONTO.");
    return false;
  }

  try {
    // Tem de acontecer como consequência direta do clique para desbloquear
    // áudio no browser antes de prepararmos o Spotify Connect device.
    await state.spotifyPlayer.activateElement?.();

    await spotifyPrepareFeatherDevice();

    els.lofiSpotifyStatus.textContent = "A CARREGAR PLAYLIST...";

    // Como acabámos de confirmar que o Feather é o device ativo, omitimos
    // device_id aqui. Isto evita o erro intermitente `Device not found` que
    // ocorre quando o id do SDK ainda está a propagar pela Player Web API.
    await spotifyApiRetry("/me/player/play", {
      method: "PUT",
      body: {
        context_uri: contextUri,
        position_ms: 0
      }
    });

    await spotifySleep(650);

    let current = await state.spotifyPlayer.getCurrentState();

    // Há contas/browsers em que o estado local demora mais uma ronda.
    if (!current) {
      await spotifySleep(650);
      current = await state.spotifyPlayer.getCurrentState();
    }

    if (current?.paused) {
      try {
        await state.spotifyPlayer.resume();
      } catch {}
    }

    els.lofiSpotifyStatus.textContent = "ONLINE";
    return true;
  } catch (error) {
    console.error("[FEATHER] Spotify start playlist:", error);
    els.lofiSpotifyStatus.textContent = "ERRO AO TOCAR";
    showToast(`SPOTIFY // ${error.message || "NÃO FOI POSSÍVEL TOCAR A PLAYLIST."}`);
    return false;
  }
}

async function spotifyTogglePlay() {
  if (!state.spotifyPlayer || !state.spotifyDeviceId) {
    showToast("SPOTIFY // LIGA A TUA CONTA PRIMEIRO.");
    return;
  }

  try {
    // Chamada imediatamente no click para desbloquear áudio no browser.
    await state.spotifyPlayer.activateElement?.();
    const current = await state.spotifyPlayer.getCurrentState();

    if (!current) {
      await spotifyStartSelectedPlaylist();
      return;
    }

    await state.spotifyPlayer.togglePlay();
  } catch (error) {
    console.error("[FEATHER] Spotify toggle:", error);
    els.lofiSpotifyStatus.textContent = "ERRO";
    showToast(`SPOTIFY // ${error.message || "NÃO FOI POSSÍVEL ALTERAR A REPRODUÇÃO."}`);
  }
}

async function spotifyPrevious() {
  if (!state.spotifyPlayer) return;
  try {
    await state.spotifyPlayer.previousTrack();
  } catch (error) {
    console.error(error);
  }
}

async function spotifyNext() {
  if (!state.spotifyPlayer) return;
  try {
    await state.spotifyPlayer.nextTrack();
  } catch (error) {
    console.error(error);
  }
}

async function spotifyToggleShuffle() {
  if (!state.spotifyDeviceId) return;
  const next = !state.spotifyShuffle;

  try {
    await spotifyApiRetry("/me/player/shuffle", {
      method: "PUT",
      query: {state: next, device_id: state.spotifyDeviceId}
    });
    state.spotifyShuffle = next;
    renderLofiPlaybackState();
    showToast(next ? "LOFI // ALEATÓRIO ATIVO." : "LOFI // ALEATÓRIO DESATIVADO.");
  } catch (error) {
    console.error(error);
    showToast("SPOTIFY // NÃO FOI POSSÍVEL ALTERAR O ALEATÓRIO.");
  }
}

async function spotifyToggleRepeat() {
  if (!state.spotifyDeviceId) return;
  const next = state.spotifyRepeat === "track" ? "off" : "track";

  try {
    await spotifyApiRetry("/me/player/repeat", {
      method: "PUT",
      query: {state: next, device_id: state.spotifyDeviceId}
    });
    state.spotifyRepeat = next;
    renderLofiPlaybackState();
    showToast(next === "track" ? "LOFI // LOOP DA MÚSICA ATIVO." : "LOFI // LOOP DESATIVADO.");
  } catch (error) {
    console.error(error);
    showToast("SPOTIFY // NÃO FOI POSSÍVEL ALTERAR O LOOP.");
  }
}

let spotifyVolumeTimer = null;
function setSpotifyVolume(value) {
  const volume = Math.max(0, Math.min(1, Number(value)));
  state.spotifyVolume = volume;
  if (volume > 0) state.spotifyPreviousVolume = volume;
  updateLofiVolumeUi();

  clearTimeout(spotifyVolumeTimer);
  spotifyVolumeTimer = setTimeout(async () => {
    try {
      await state.spotifyPlayer?.setVolume(volume);
    } catch (error) {
      console.error("[FEATHER] Spotify volume:", error);
    }
  }, 45);
}

function toggleSpotifyMute() {
  if (state.spotifyVolume > 0) {
    state.spotifyPreviousVolume = state.spotifyVolume;
    setSpotifyVolume(0);
  } else {
    setSpotifyVolume(state.spotifyPreviousVolume || 0.65);
  }
}

function spotifyLogout() {
  try {
    state.spotifyPlayer?.disconnect();
  } catch {}

  state.spotifyPlayer = null;
  state.spotifyDeviceId = "";
  state.spotifyAccount = null;
  state.spotifyCurrentState = null;
  state.spotifyConnected = false;
  state.lofiPlaying = false;
  state.spotifyShuffle = false;
  state.spotifyRepeat = "off";
  clearSpotifyToken();

  els.lofiSpotifyStatus.textContent = "OFFLINE";
  renderSpotifyTrackState(null);
  updateSpotifyAuthUi();
  setSpotifyControlsEnabled(false);
  showToast("SPOTIFY // CONTA DESLIGADA.");
}

function selectLofiPlaylist(id) {
  if (!state.lofiPlaylists.some(item => item.id === id)) return;
  const wasPlaying = state.lofiPlaying;
  state.selectedLofiPlaylistId = id;
  renderLofiView();

  if (wasPlaying && state.spotifyConnected) {
    spotifyStartSelectedPlaylist();
  }
}

function renderLofiStationList() {
  if (!els.lofiStationList) return;
  const items = sortedLofiPlaylists();
  els.lofiStationList.innerHTML = "";

  for (const item of items) {
    const campaign = lofiCampaign(item);
    const cover = lofiArtwork(item);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "lofi-station-card";
    button.classList.toggle("active", item.id === state.selectedLofiPlaylistId);

    const art = document.createElement("div");
    art.className = "lofi-station-art";
    if (cover) {
      const img = document.createElement("img");
      img.src = cover;
      img.alt = "";
      art.appendChild(img);
    } else {
      const fallback = document.createElement("span");
      fallback.textContent = safeText(campaign?.code, "FA").slice(0, 2);
      art.appendChild(fallback);
    }

    const copy = document.createElement("div");
    copy.className = "lofi-station-card-copy";
    const small = document.createElement("small");
    small.textContent = safeText(campaign?.title, "FEATHER STUDIOS");
    const strong = document.createElement("strong");
    strong.textContent = safeText(item.name, "Feather Lofi");
    const meta = document.createElement("span");
    meta.textContent = "SPOTIFY CONNECT";
    copy.append(small, strong, meta);
    button.append(art, copy);
    button.addEventListener("click", () => selectLofiPlaylist(item.id));
    els.lofiStationList.appendChild(button);
  }
}

function renderLofiView() {
  if (!els.lofiView) return;
  const item = ensureLofiSelection();
  const items = sortedLofiPlaylists();

  els.lofiEmpty.classList.toggle("hidden", Boolean(items.length));
  els.lofiExperience.classList.toggle("hidden", !items.length);
  if (!item) {
    els.lofiStationList.innerHTML = "";
    return;
  }

  renderLofiStationList();
  const campaign = lofiCampaign(item);
  const cover = lofiArtwork(item);
  const background = lofiBackground(item);
  const spotifyUrl = normalizeSpotifyUrl(item.spotifyUrl, "playlist");

  els.lofiStationName.textContent = safeText(item.name, "Feather Lofi");
  els.lofiStationDescription.textContent = safeText(item.description, "Playlist oficial selecionada para este arquivo.");
  els.lofiCampaignName.textContent = safeText(campaign?.title, "FEATHER STUDIOS");
  els.lofiCampaignCode.textContent = `${safeText(campaign?.code, "FA")} // AUDIO ARCHIVE`;

  els.lofiCover.innerHTML = "";
  if (cover) {
    const img = document.createElement("img");
    img.src = cover;
    img.alt = safeText(item.name, "Feather Lofi");
    els.lofiCover.appendChild(img);
  } else {
    const fallback = document.createElement("span");
    fallback.textContent = safeText(campaign?.code, "FA").slice(0, 2);
    els.lofiCover.appendChild(fallback);
  }

  els.lofiBackdrop.style.backgroundImage = background
    ? `linear-gradient(180deg,rgba(10,9,8,.50),rgba(10,9,8,.94)),url("${background.replace(/"/g, "%22")}")`
    : "radial-gradient(circle at 70% 10%,rgba(103,72,44,.25),transparent 40%),linear-gradient(180deg,#19140f,#0d0c0a)";

  els.lofiSpotifyLink.href = spotifyUrl || "#";
  els.lofiSpotifyLink.classList.toggle("hidden", !spotifyUrl);

  updateSpotifyAuthUi();
  renderLofiPlaybackState();
  setSpotifyControlsEnabled(Boolean(state.spotifyConnected && state.spotifyDeviceId));

  els.lofiControlHint.textContent = state.spotifyConnected
    ? "PLAYER ONLINE // VOLUME, ANTERIOR, SEGUINTE, ALEATÓRIO E LOOP ATIVOS."
    : readSpotifyToken()
      ? "A PREPARAR O SPOTIFY CONNECT..."
      : "LIGA O SPOTIFY PARA ATIVAR O PLAYER.";

  if (readSpotifyToken() && !state.spotifyPlayer) {
    initSpotifyPlayer();
  }
}

function renderLofiCampaignOptions() {
  if (!els.lofiCampaignSelect) return;
  const current = els.lofiCampaignSelect.value;
  els.lofiCampaignSelect.innerHTML = "";
  const campaigns = [...state.campaigns].sort((a, b) => (a.title || "").localeCompare(b.title || "", "pt"));

  if (!campaigns.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "CRIA PRIMEIRO UM ARQUIVO";
    els.lofiCampaignSelect.appendChild(option);
    els.lofiCampaignSelect.disabled = true;
    return;
  }

  els.lofiCampaignSelect.disabled = false;
  for (const campaign of campaigns) {
    const option = document.createElement("option");
    option.value = campaign.id;
    option.textContent = `${safeText(campaign.code)} — ${safeText(campaign.title)}`;
    els.lofiCampaignSelect.appendChild(option);
  }

  if (current && campaigns.some(c => c.id === current)) els.lofiCampaignSelect.value = current;
}

function resetLofiForm() {
  if (!els.lofiForm) return;
  els.lofiForm.reset();
  els.lofiEditId.value = "";
  els.lofiFormTitle.textContent = "Nova Estação";
  els.lofiSaveBtn.textContent = "CRIAR ESTAÇÃO";
  els.lofiCancelEditBtn.classList.add("hidden");
  els.lofiFormMessage.textContent = "";
  renderLofiCampaignOptions();
}

function editLofiStation(item) {
  renderLofiCampaignOptions();
  els.lofiEditId.value = item.id;
  els.lofiCampaignSelect.value = item.campaignId || "";
  els.lofiNameInput.value = item.name || "";
  els.lofiSpotifyUrlInput.value = item.spotifyUrl || "";
  els.lofiCoverUrlInput.value = item.coverUrl || "";
  els.lofiBackgroundUrlInput.value = item.backgroundUrl || "";
  els.lofiDescriptionInput.value = item.description || "";
  els.lofiFormTitle.textContent = "Editar Estação";
  els.lofiSaveBtn.textContent = "GUARDAR ESTAÇÃO";
  els.lofiCancelEditBtn.classList.remove("hidden");
  els.lofiFormMessage.textContent = "";
  els.lofiManagePanel.scrollIntoView({behavior: "smooth", block: "start"});
}

async function deleteLofiStation(item) {
  if (!isAdmin()) return;
  if (!confirm(`Eliminar a estação "${safeText(item.name)}"?`)) return;

  try {
    await commitDeletes([doc(db, "lofiPlaylists", item.id)]);
    if (els.lofiEditId.value === item.id) resetLofiForm();
    if (state.selectedLofiPlaylistId === item.id) state.selectedLofiPlaylistId = null;
    showToast("LOFI // ESTAÇÃO ELIMINADA.");
  } catch (error) {
    console.error("[FEATHER] Erro ao eliminar estação:", error);
    showToast("ERRO // Não foi possível eliminar a estação.");
  }
}

function renderLofiManagement() {
  if (!isAdmin() || !els.lofiManageList) return;
  renderLofiCampaignOptions();
  const items = sortedLofiPlaylists();
  els.lofiManageList.innerHTML = "";

  if (!items.length) {
    els.lofiManageList.innerHTML = `<div class="people-empty-inline">Nenhuma estação criada.</div>`;
    return;
  }

  for (const item of items) {
    const campaign = lofiCampaign(item);
    const row = document.createElement("div");
    row.className = "lofi-manage-row";
    const copy = document.createElement("div");
    copy.className = "lofi-manage-copy";
    const meta = document.createElement("span");
    meta.textContent = `${safeText(campaign?.code, "FA")} // SPOTIFY SDK`;
    const name = document.createElement("strong");
    name.textContent = safeText(item.name);
    const detail = document.createElement("p");
    detail.textContent = safeText(campaign?.title, "FEATHER STUDIOS");
    copy.append(meta, name, detail);

    const actions = document.createElement("div");
    actions.className = "people-manage-actions";
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "edit";
    edit.textContent = "EDITAR";
    edit.addEventListener("click", () => editLofiStation(item));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete";
    remove.textContent = "ELIMINAR";
    remove.addEventListener("click", () => deleteLofiStation(item));
    actions.append(edit, remove);
    row.append(copy, actions);
    els.lofiManageList.appendChild(row);
  }
}

const NEWS_CATEGORIES = new Set([
  "SISTEMA",
  "TEMPORADA",
  "EPISÓDIO",
  "PARCERIA",
  "EVENTO",
  "PRODUÇÃO",
  "COMUNICADO",
  "OUTRO"
]);

function normalizeNewsCategory(value) {
  const category = String(value || "").trim().toUpperCase();
  return NEWS_CATEGORIES.has(category) ? category : "COMUNICADO";
}

function newsTimeMs(item) {
  return (
    timestampToMs(item?.publishedAt) ||
    timestampToMs(item?.createdAt) ||
    timestampToMs(item?.updatedAt)
  );
}

function formatNewsDate(item) {
  const ms = newsTimeMs(item);
  if (!ms) return "DATA NÃO REGISTADA";

  return new Intl.DateTimeFormat("pt-PT", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  })
    .format(new Date(ms))
    .replace(".", "")
    .toUpperCase();
}

function sortedNews() {
  return [...state.news].sort((a, b) => newsTimeMs(b) - newsTimeMs(a));
}

function newsCampaignLabel(item) {
  if (!item?.campaignId) return "";
  const campaign = state.campaigns.find(c => c.id === item.campaignId);
  return campaign ? `${safeText(campaign.code)} — ${safeText(campaign.title)}` : "";
}

function isRecentNews(item) {
  const ms = newsTimeMs(item);
  if (!ms) return false;
  const age = Date.now() - ms;
  return age >= 0 && age < 48 * 60 * 60 * 1000;
}

function newsExcerpt(text, max = 210) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

function applyNewsCategoryClass(element, category) {
  if (!element) return;

  [
    "news-cat-sistema",
    "news-cat-temporada",
    "news-cat-episodio",
    "news-cat-parceria",
    "news-cat-evento",
    "news-cat-producao",
    "news-cat-comunicado",
    "news-cat-outro"
  ].forEach(cls => element.classList.remove(cls));

  const key = normalizeNewsCategory(category)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  element.classList.add(`news-cat-${key}`);
}

function renderNewsNavState() {
  if (!els.newsNavDot) return;
  els.newsNavDot.classList.toggle(
    "hidden",
    !sortedNews().some(isRecentNews)
  );
}

function renderLatestNews() {
  if (!els.latestNewsSection) return;

  const latest = sortedNews()[0];

  if (!latest) {
    els.latestNewsSection.classList.add("hidden");
    renderNewsNavState();
    return;
  }

  els.latestNewsSection.classList.remove("hidden");
  els.latestNewsDate.textContent = formatNewsDate(latest);
  els.latestNewsCategory.textContent = normalizeNewsCategory(latest.category);
  applyNewsCategoryClass(els.latestNewsCategory, latest.category);
  els.latestNewsTitle.textContent = safeText(latest.title, "Novidade RPG");
  els.latestNewsExcerpt.textContent = newsExcerpt(latest.body, 180);

  els.latestNewsCard.onclick = () => {
    switchView("news");
    openNewsModal(latest.id);
  };

  renderNewsNavState();
}

function createNewsCard(item, {featured = false} = {}) {
  const article = document.createElement("article");
  article.className = `news-card${featured ? " featured" : ""}`;

  const image = safeHttpUrl(item.imageUrl);
  const campaignLabel = newsCampaignLabel(item);
  const category = normalizeNewsCategory(item.category);

  if (image) {
    const visual = document.createElement("div");
    visual.className = "news-card-image";
    visual.style.backgroundImage = `linear-gradient(180deg,rgba(8,7,6,.05),rgba(8,7,6,.62)),url("${image.replace(/"/g, "%22")}")`;
    article.appendChild(visual);
  }

  const content = document.createElement("div");
  content.className = "news-card-content";

  const top = document.createElement("div");
  top.className = "news-card-top";

  const badge = document.createElement("span");
  badge.className = "news-category-badge";
  badge.textContent = category;
  applyNewsCategoryClass(badge, category);
  top.appendChild(badge);

  const date = document.createElement("time");
  date.textContent = formatNewsDate(item);
  top.appendChild(date);

  content.appendChild(top);

  if (item.featured) {
    const featuredBadge = document.createElement("span");
    featuredBadge.className = "news-featured-label";
    featuredBadge.textContent = "DESTAQUE";
    content.appendChild(featuredBadge);
  }

  const title = document.createElement("h2");
  title.textContent = safeText(item.title, "Novidade RPG");
  content.appendChild(title);

  if (campaignLabel) {
    const campaign = document.createElement("div");
    campaign.className = "news-card-campaign";
    campaign.textContent = campaignLabel;
    content.appendChild(campaign);
  }

  const excerpt = document.createElement("p");
  excerpt.textContent = newsExcerpt(item.body, featured ? 300 : 190);
  content.appendChild(excerpt);

  const open = document.createElement("button");
  open.type = "button";
  open.className = "news-card-open";
  open.textContent = "LER COMUNICADO →";
  open.addEventListener("click", () => openNewsModal(item.id));
  content.appendChild(open);

  article.appendChild(content);
  return article;
}

function renderNewsView() {
  if (!els.newsFeed) return;

  const items = sortedNews();
  els.newsFeedMeta.textContent = `${items.length} ${items.length === 1 ? "PUBLICAÇÃO" : "PUBLICAÇÕES"}`;

  els.newsFeatured.innerHTML = "";
  els.newsFeatured.classList.add("hidden");
  els.newsFeed.innerHTML = "";

  if (!items.length) {
    els.newsFeed.innerHTML = `
      <div class="news-empty">
        <span>SEM COMUNICADOS</span>
        <p>Quando houver novidades da Feather Studios, aparecem aqui.</p>
      </div>`;
    return;
  }

  const featured = items.find(item => item.featured === true) || null;
  const regularItems = featured ? items.filter(item => item.id !== featured.id) : items;

  if (featured) {
    els.newsFeatured.classList.remove("hidden");
    els.newsFeatured.appendChild(createNewsCard(featured, {featured:true}));
  }

  for (const item of regularItems) {
    els.newsFeed.appendChild(createNewsCard(item));
  }
}

function openNewsModal(newsId) {
  const item = state.news.find(entry => entry.id === newsId);
  if (!item) return;

  const image = safeHttpUrl(item.imageUrl);
  if (image) {
    els.newsModalImage.style.backgroundImage =
      `linear-gradient(180deg,rgba(12,10,8,.06),rgba(12,10,8,.68)),url("${image.replace(/"/g, "%22")}")`;
    els.newsModalImage.classList.remove("hidden");
  } else {
    els.newsModalImage.style.backgroundImage = "";
    els.newsModalImage.classList.add("hidden");
  }

  els.newsModalCategory.textContent = normalizeNewsCategory(item.category);
  applyNewsCategoryClass(els.newsModalCategory, item.category);
  els.newsModalDate.textContent = formatNewsDate(item);
  els.newsModalTitle.textContent = safeText(item.title, "Novidade RPG");

  const campaignLabel = newsCampaignLabel(item);
  els.newsModalCampaign.textContent = campaignLabel;
  els.newsModalCampaign.classList.toggle("hidden", !campaignLabel);

  els.newsModalText.textContent = safeText(item.body, "Sem conteúdo.");

  const link = safeHttpUrl(item.linkUrl);
  els.newsModalLink.classList.toggle("hidden", !link);
  els.newsModalLink.href = link || "#";

  openModal(els.newsModal);
}

function renderNewsCampaignOptions() {
  if (!els.newsCampaign) return;

  const current = els.newsCampaign.value;
  els.newsCampaign.innerHTML = `<option value="">GERAL // FEATHER STUDIOS</option>`;

  for (const campaign of [...state.campaigns].sort((a,b) =>
    (a.title || "").localeCompare(b.title || "", "pt")
  )) {
    const option = document.createElement("option");
    option.value = campaign.id;
    option.textContent = `${safeText(campaign.code)} — ${safeText(campaign.title)}`;
    els.newsCampaign.appendChild(option);
  }

  if (current && state.campaigns.some(c => c.id === current)) {
    els.newsCampaign.value = current;
  }
}

function resetNewsForm() {
  if (!els.newsForm) return;

  els.newsForm.reset();
  els.newsEditId.value = "";
  els.newsCategory.value = "SISTEMA";
  els.newsFormTitle.textContent = "Nova Novidade";
  els.newsSaveBtn.textContent = "PUBLICAR NOVIDADE";
  els.newsCancelEditBtn.classList.add("hidden");
  els.newsFormMessage.textContent = "";
  renderNewsCampaignOptions();
}

function editNews(item) {
  renderNewsCampaignOptions();

  els.newsEditId.value = item.id;
  els.newsCategory.value = normalizeNewsCategory(item.category);
  els.newsCampaign.value = item.campaignId || "";
  els.newsTitleInput.value = item.title || "";
  els.newsImageUrl.value = item.imageUrl || "";
  els.newsBodyInput.value = item.body || "";
  els.newsLinkUrl.value = item.linkUrl || "";
  els.newsFeaturedInput.checked = item.featured === true;

  els.newsFormTitle.textContent = "Editar Novidade";
  els.newsSaveBtn.textContent = "GUARDAR ALTERAÇÕES";
  els.newsCancelEditBtn.classList.remove("hidden");
  els.newsFormMessage.textContent = "";

  els.newsManagePanel.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

async function deleteNews(item) {
  if (!isAdmin()) return;

  if (!confirm(`Eliminar a novidade "${safeText(item.title)}"?`)) {
    return;
  }

  try {
    await commitDeletes([doc(db, "news", item.id)]);
    if (els.newsEditId.value === item.id) {
      resetNewsForm();
    }
    showToast("NOVIDADE ELIMINADA.");
  } catch (error) {
    console.error("[FEATHER] Erro ao eliminar novidade:", error);
    showToast("ERRO // Não foi possível eliminar a novidade.");
  }
}

function renderNewsManagement() {
  if (!isAdmin() || !els.newsManageList) return;

  renderNewsCampaignOptions();

  const items = sortedNews();
  els.newsManageList.innerHTML = "";

  if (!items.length) {
    els.newsManageList.innerHTML =
      `<div class="people-empty-inline">Nenhuma novidade publicada.</div>`;
    return;
  }

  for (const item of items) {
    const row = document.createElement("div");
    row.className = "news-manage-row";

    const category = normalizeNewsCategory(item.category);
    const campaignLabel = newsCampaignLabel(item);

    row.innerHTML = `
      <div class="news-manage-copy">
        <div class="news-manage-meta">
          <span class="news-category-badge"></span>
          <small>${formatNewsDate(item)}</small>
          ${item.featured ? `<b>DESTAQUE</b>` : ""}
        </div>
        <strong></strong>
        <p>${campaignLabel ? `${campaignLabel} • ` : ""}${newsExcerpt(item.body, 120)}</p>
      </div>

      <div class="people-manage-actions">
        <button type="button" class="edit">EDITAR</button>
        <button type="button" class="delete">ELIMINAR</button>
      </div>`;

    const badge = row.querySelector(".news-category-badge");
    badge.textContent = category;
    applyNewsCategoryClass(badge, category);
    row.querySelector("strong").textContent = safeText(item.title);

    row.querySelector(".edit").addEventListener("click", () => editNews(item));
    row.querySelector(".delete").addEventListener("click", () => deleteNews(item));

    els.newsManageList.appendChild(row);
  }
}

function publishedCampaignMap() {
  return new Map(
    state.campaigns
      .filter(campaign => isCampaignVisible(campaign))
      .map(campaign => [campaign.id, campaign])
  );
}

function getPublishedEpisodeRankingData() {
  const campaignMap = publishedCampaignMap();

  return state.episodes
    .filter(episode => campaignMap.has(episode.campaignId))
    .map(episode => {
      const stats = ratingStats(episode.id);
      const dominantScore = stats.winners.length
        ? Math.max(...stats.winners)
        : 0;

      return {
        episode,
        campaign: campaignMap.get(episode.campaignId),
        stats,
        dominantScore,
        legendaryVotes: stats.counts[6] || 0,
        totalVotes: stats.ratings.length
      };
    });
}

function openEpisodeFromRanking(episode) {
  state.selectedCampaignId = episode.campaignId;
  switchView("archive");
  renderAll();

  setTimeout(() => {
    document
      .querySelector(`[data-episode-id="${episode.id}"]`)
      ?.scrollIntoView({
        behavior: "smooth",
        block: "center"
      });
  }, 80);
}

function buildRankingRow(item, position, valueHtml) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ranking-row";

  button.innerHTML = `
    <span class="ranking-position">${String(position).padStart(2, "0")}</span>
    <span class="ranking-info">
      <strong></strong>
      <small></small>
    </span>
    <span class="ranking-value">${valueHtml}</span>
  `;

  button.querySelector(".ranking-info strong").textContent =
    `${item.campaign.code || "ARQ"}-${String(item.episode.number || 0).padStart(3, "0")} — ${item.episode.title || "Sem título"}`;

  button.querySelector(".ranking-info small").textContent =
    `${item.campaign.title || "Arquivo"}${isNewEpisode(item.episode) ? " • NEW EP" : ""}`;

  button.addEventListener("click", () => {
    openEpisodeFromRanking(item.episode);
  });

  return button;
}

function fillRankingList(container, items, formatter) {
  container.innerHTML = "";

  if (!items.length) {
    container.innerHTML =
      `<div class="ranking-empty">Ainda não existem dados suficientes.</div>`;
    return;
  }

  items.slice(0, 10).forEach((item, index) => {
    container.appendChild(
      buildRankingRow(
        item,
        index + 1,
        formatter(item)
      )
    );
  });
}


function ratingMapScoreText(stats) {
  if (!stats.ratings.length) return "—";

  if (stats.winners.length > 1) {
    return "≋";
  }

  const score = stats.winners[0];
  return score === 6 ? "✦" : `${score}★`;
}

function ratingMapScoreClass(stats) {
  if (!stats.ratings.length) return "score-none";
  if (stats.winners.length > 1) return "score-tie";

  return `score-${stats.winners[0]}`;
}

function dominantScoreForSummary(stats) {
  if (!stats.ratings.length || !stats.winners.length) return null;

  return stats.winners.length === 1
    ? stats.winners[0]
    : Math.max(...stats.winners);
}

function renderRatingMapCampaignOptions() {
  const campaigns = state.campaigns
    .filter(campaign => isCampaignVisible(campaign))
    .sort((a, b) =>
      (a.title || "").localeCompare(b.title || "", "pt")
    );

  els.ratingMapCampaignSelect.innerHTML = "";

  if (!campaigns.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Nenhum arquivo disponível";
    els.ratingMapCampaignSelect.appendChild(option);
    state.selectedRatingMapCampaignId = null;
    return [];
  }

  if (
    !state.selectedRatingMapCampaignId ||
    !campaigns.some(c => c.id === state.selectedRatingMapCampaignId)
  ) {
    state.selectedRatingMapCampaignId = campaigns[0].id;
  }

  for (const campaign of campaigns) {
    const option = document.createElement("option");
    option.value = campaign.id;
    option.textContent = `${safeText(campaign.code)} — ${safeText(campaign.title)}`;
    els.ratingMapCampaignSelect.appendChild(option);
  }

  els.ratingMapCampaignSelect.value = state.selectedRatingMapCampaignId;
  return campaigns;
}

function renderRatingMap() {
  const campaigns = renderRatingMapCampaignOptions();

  if (!campaigns.length) {
    els.ratingMapSummary.innerHTML = "";
    els.ratingMapGrid.innerHTML =
      `<div class="rating-map-empty">Ainda não existem arquivos públicos.</div>`;
    return;
  }

  const campaign = campaigns.find(
    item => item.id === state.selectedRatingMapCampaignId
  ) || campaigns[0];

  if (!campaign) return;

  const episodes = state.episodes
    .filter(episode => episode.campaignId === campaign.id)
    .sort((a, b) => Number(a.number || 0) - Number(b.number || 0));

  const episodeStats = episodes.map(episode => ({
    episode,
    stats: ratingStats(episode.id)
  }));

  const totalRatings = episodeStats.reduce(
    (sum, item) => sum + item.stats.ratings.length,
    0
  );

  const ratedEpisodes = episodeStats.filter(
    item => item.stats.ratings.length > 0
  );

  const legendaryEpisodes = episodeStats.filter(
    item => item.stats.winners.length === 1 &&
      item.stats.winners[0] === 6
  ).length;

  const allDominantScores = ratedEpisodes
    .map(item => dominantScoreForSummary(item.stats))
    .filter(score => score !== null);

  const dominantCounts = {1:0,2:0,3:0,4:0,5:0,6:0};

  for (const score of allDominantScores) {
    dominantCounts[score] += 1;
  }

  const maxDominantCount = Math.max(
    0,
    ...Object.values(dominantCounts)
  );

  let mostCommonDominant = "—";

  if (maxDominantCount > 0) {
    const winners = Object.entries(dominantCounts)
      .filter(([, count]) => count === maxDominantCount)
      .map(([score]) => Number(score));

    mostCommonDominant = winners.length === 1
      ? (winners[0] === 6 ? "✦ LENDÁRIA" : `${winners[0]}★`)
      : `EMPATE // ${winners.map(score => score === 6 ? "✦" : `${score}★`).join(" + ")}`;
  }

  els.ratingMapSummary.innerHTML = `
    <div>
      <span>ARQUIVO</span>
      <strong></strong>
    </div>
    <div>
      <span>EPISÓDIOS</span>
      <strong>${episodes.length}</strong>
    </div>
    <div>
      <span>AVALIAÇÕES</span>
      <strong>${totalRatings}</strong>
    </div>
    <div>
      <span>MAIS COMUM</span>
      <strong>${mostCommonDominant}</strong>
    </div>
    <div>
      <span>LENDÁRIOS</span>
      <strong>${legendaryEpisodes}</strong>
    </div>
  `;

  els.ratingMapSummary.querySelector("div strong").textContent =
    safeText(campaign.title);

  els.ratingMapGrid.innerHTML = "";

  if (!episodes.length) {
    els.ratingMapGrid.innerHTML =
      `<div class="rating-map-empty">Este arquivo ainda não tem episódios.</div>`;
    return;
  }

  const headerRow = document.createElement("div");
  headerRow.className = "rating-map-row rating-map-header-row";

  for (const { episode } of episodeStats) {
    const head = document.createElement("div");
    head.className = "rating-map-episode-head";
    head.textContent = `EP${String(episode.number || 0).padStart(2, "0")}`;

    if (isNewEpisode(episode)) {
      const newMark = document.createElement("span");
      newMark.textContent = "NEW";
      head.appendChild(newMark);
    }

    headerRow.appendChild(head);
  }

  els.ratingMapGrid.appendChild(headerRow);

  const scoreRow = document.createElement("div");
  scoreRow.className = "rating-map-row rating-map-score-row";

  const archiveLabel = document.createElement("div");
  archiveLabel.className = "rating-map-archive-label";
  archiveLabel.textContent = safeText(campaign.code, "ARQ");
  scoreRow.appendChild(archiveLabel);

  for (const { episode, stats } of episodeStats) {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className =
      `rating-map-cell ${ratingMapScoreClass(stats)}`;

    const scoreText = ratingMapScoreText(stats);
    cell.innerHTML = `<strong>${scoreText}</strong>`;

    const distributionText = [6,5,4,3,2,1]
      .filter(score => stats.counts[score] > 0)
      .map(score =>
        `${score === 6 ? "✦" : `${score}★`}: ${stats.counts[score]}`
      )
      .join(" • ");

    let title =
      `EP${String(episode.number || 0).padStart(2, "0")} — ${episode.title || "Sem título"}\n`;

    if (!stats.ratings.length) {
      title += "Sem avaliações";
    } else {
      title += `Classificação: ${dominantLabel(stats.winners)}\n`;
      title += `${stats.ratings.length} avaliação${stats.ratings.length === 1 ? "" : "ões"}`;

      if (distributionText) {
        title += `\n${distributionText}`;
      }
    }

    cell.title = title;
    cell.setAttribute("aria-label", title.replaceAll("\n", ". "));

    if (isNewEpisode(episode)) {
      const badge = document.createElement("span");
      badge.className = "rating-map-cell-new";
      badge.textContent = "NEW";
      cell.appendChild(badge);
    }

    cell.addEventListener("click", () => {
      openEpisodeFromRanking(episode);
    });

    scoreRow.appendChild(cell);
  }

  els.ratingMapGrid.appendChild(scoreRow);
}


function getCampaignDurationRankingData() {
  const campaigns = state.campaigns.filter(campaign =>
    isCampaignVisible(campaign)
  );

  return campaigns
    .map(campaign => {
      const episodes = state.episodes.filter(
        episode => episode.campaignId === campaign.id
      );

      const totalMinutes = episodes.reduce(
        (sum, episode) =>
          sum + parseDurationMinutes(episode.duration),
        0
      );

      const playerIds = new Set();

      for (const episode of episodes) {
        for (const participant of normalizedParticipants(episode)) {
          if (participant.playerId) {
            playerIds.add(participant.playerId);
          }
        }
      }

      const players = [...playerIds]
        .map(playerId => playerById(playerId))
        .filter(Boolean)
        .sort((a, b) =>
          (a.name || "").localeCompare(b.name || "", "pt")
        );

      return {
        campaign,
        episodes,
        episodeCount: episodes.length,
        totalMinutes,
        players,
        playerCount: players.length
      };
    })
    .filter(item => item.totalMinutes > 0)
    .sort((a, b) =>
      b.totalMinutes - a.totalMinutes ||
      b.episodeCount - a.episodeCount ||
      (a.campaign.title || "").localeCompare(
        b.campaign.title || "",
        "pt"
      )
    )
    .slice(0, 20);
}

function openCampaignFromDurationRanking(campaignId) {
  if (!campaignId) return;

  state.selectedCampaignId = campaignId;
  switchView("archive");
  renderAll();

  setTimeout(() => {
    els.archiveShell?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }, 80);
}

function renderCampaignDurationRanking() {
  if (!els.longestCampaignsRanking) return;

  const data = getCampaignDurationRankingData();
  els.longestCampaignsRanking.innerHTML = "";

  if (!data.length) {
    els.longestCampaignsRanking.innerHTML = `
      <div class="duration-ranking-empty">
        Ainda não existem durações suficientes para criar este ranking.
      </div>`;
    return;
  }

  const maxMinutes = Math.max(
    ...data.map(item => item.totalMinutes),
    1
  );

  for (const [index, item] of data.entries()) {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "duration-ranking-row";

    const percentage = Math.max(
      3,
      (item.totalMinutes / maxMinutes) * 100
    );

    row.innerHTML = `
      <span class="duration-ranking-position">
        ${String(index + 1).padStart(2, "0")}
      </span>

      <span class="duration-ranking-main">
        <span class="duration-ranking-title-line">
          <strong></strong>
          <small></small>
        </span>

        <span class="duration-ranking-stats">
          <span>
            <b>${item.episodeCount}</b>
            EPISÓDIO${item.episodeCount === 1 ? "" : "S"}
          </span>
          <i></i>
          <span>
            <b>${formatMinutes(item.totalMinutes)}</b>
            TEMPO TOTAL
          </span>
          <i></i>
          <span>
            <b>${item.playerCount}</b>
            PLAYER${item.playerCount === 1 ? "" : "S"} ÚNICO${item.playerCount === 1 ? "" : "S"}
          </span>
        </span>

        <span class="duration-ranking-bar">
          <span style="width:${percentage.toFixed(2)}%"></span>
        </span>

        <span class="duration-ranking-players"></span>
      </span>

      <span class="duration-ranking-time">
        ${formatMinutes(item.totalMinutes)}
        <small>${Math.round(item.totalMinutes / 60 * 10) / 10} HORAS</small>
      </span>
    `;

    row.querySelector(".duration-ranking-title-line strong").textContent =
      safeText(item.campaign.title, "Arquivo");

    row.querySelector(".duration-ranking-title-line small").textContent =
      safeText(item.campaign.code, "ARQ");

    const playersLine = row.querySelector(".duration-ranking-players");

    if (item.players.length) {
      playersLine.textContent =
        `PLAYERS // ${item.players.map(player => safeText(player.name, "Player")).join(" · ")}`;
    } else {
      playersLine.textContent = "PLAYERS // Nenhum player registado";
      playersLine.classList.add("empty");
    }

    row.title = item.players.length
      ? `${item.playerCount} players únicos: ${item.players.map(player => safeText(player.name, "Player")).join(", ")}`
      : "Nenhum player registado neste RPG.";

    row.addEventListener("click", () => {
      openCampaignFromDurationRanking(item.campaign.id);
    });

    els.longestCampaignsRanking.appendChild(row);
  }
}


function visibleEpisodesForTimeRankings() {
  const visibleCampaignIds = new Set(
    state.campaigns
      .filter(campaign => isCampaignVisible(campaign))
      .map(campaign => campaign.id)
  );

  return state.episodes.filter(
    episode =>
      visibleCampaignIds.has(episode.campaignId) &&
      parseDurationMinutes(episode.duration) > 0
  );
}

function getPlayerTimeRankingData() {
  const episodes = visibleEpisodesForTimeRankings();
  const map = new Map();

  for (const episode of episodes) {
    const duration = parseDurationMinutes(episode.duration);

    for (const participant of normalizedParticipants(episode)) {
      if (!participant.playerId) continue;

      if (!map.has(participant.playerId)) {
        map.set(participant.playerId, {
          playerId: participant.playerId,
          totalMinutes: 0,
          episodeIds: new Set(),
          campaignIds: new Set()
        });
      }

      const entry = map.get(participant.playerId);

      // Mesmo que um participante esteja duplicado por erro num episódio,
      // esse episódio só soma uma vez para o player.
      if (!entry.episodeIds.has(episode.id)) {
        entry.totalMinutes += duration;
        entry.episodeIds.add(episode.id);
        entry.campaignIds.add(episode.campaignId);
      }
    }
  }

  return [...map.values()]
    .map(entry => ({
      ...entry,
      player: playerById(entry.playerId),
      episodeCount: entry.episodeIds.size,
      campaignCount: entry.campaignIds.size
    }))
    .filter(item => item.player && item.totalMinutes > 0)
    .sort((a, b) =>
      b.totalMinutes - a.totalMinutes ||
      b.episodeCount - a.episodeCount ||
      (a.player.name || "").localeCompare(b.player.name || "", "pt")
    )
    .slice(0, 20);
}

function getEpisodeTimeRankingData() {
  return visibleEpisodesForTimeRankings()
    .map(episode => {
      const campaign = state.campaigns.find(
        item => item.id === episode.campaignId
      );

      const uniquePlayers = new Set(
        normalizedParticipants(episode)
          .map(participant => participant.playerId)
          .filter(Boolean)
      );

      return {
        episode,
        campaign,
        totalMinutes: parseDurationMinutes(episode.duration),
        playerCount: uniquePlayers.size
      };
    })
    .sort((a, b) =>
      b.totalMinutes - a.totalMinutes ||
      Number(a.episode.number || 0) - Number(b.episode.number || 0)
    )
    .slice(0, 20);
}

function getCharacterTimeRankingData() {
  const episodes = visibleEpisodesForTimeRankings();
  const map = new Map();

  for (const episode of episodes) {
    const duration = parseDurationMinutes(episode.duration);

    for (const participant of normalizedParticipants(episode)) {
      if (!participant.characterId) continue;

      if (!map.has(participant.characterId)) {
        map.set(participant.characterId, {
          characterId: participant.characterId,
          totalMinutes: 0,
          episodeIds: new Set()
        });
      }

      const entry = map.get(participant.characterId);

      if (!entry.episodeIds.has(episode.id)) {
        entry.totalMinutes += duration;
        entry.episodeIds.add(episode.id);
      }
    }
  }

  return [...map.values()]
    .map(entry => {
      const character = characterById(entry.characterId);
      const player = playerById(character?.playerId);
      const campaign = state.campaigns.find(
        item => item.id === character?.campaignId
      );

      return {
        ...entry,
        character,
        player,
        campaign,
        episodeCount: entry.episodeIds.size
      };
    })
    .filter(item =>
      item.character &&
      item.totalMinutes > 0 &&
      (!item.campaign || isCampaignVisible(item.campaign))
    )
    .sort((a, b) =>
      b.totalMinutes - a.totalMinutes ||
      b.episodeCount - a.episodeCount ||
      (a.character.name || "").localeCompare(
        b.character.name || "",
        "pt"
      )
    )
    .slice(0, 20);
}

function createTimeRankingRow({
  position,
  title,
  subtitle,
  totalMinutes,
  details = [],
  imageUrl = "",
  fallback = "?",
  onClick = null
}) {
  const row = document.createElement("button");
  row.type = "button";
  row.className = "time-ranking-row";

  const visual = document.createElement("span");
  visual.className = "time-ranking-visual";

  const safeImage = safeHttpUrl(imageUrl);
  if (safeImage) {
    const img = document.createElement("img");
    img.src = safeImage;
    img.alt = "";
    visual.appendChild(img);
  } else {
    const letter = document.createElement("span");
    letter.textContent = String(fallback || "?").charAt(0).toUpperCase();
    visual.appendChild(letter);
  }

  const copy = document.createElement("span");
  copy.className = "time-ranking-copy";

  const top = document.createElement("span");
  top.className = "time-ranking-title";

  const rank = document.createElement("b");
  rank.textContent = `#${String(position).padStart(2, "0")}`;

  const name = document.createElement("strong");
  name.textContent = title;

  top.append(rank, name);

  const sub = document.createElement("small");
  sub.textContent = subtitle || "—";

  const meta = document.createElement("span");
  meta.className = "time-ranking-meta";

  for (const [index, detail] of details.entries()) {
    if (index > 0) {
      const dot = document.createElement("i");
      meta.appendChild(dot);
    }

    const item = document.createElement("span");
    item.textContent = detail;
    meta.appendChild(item);
  }

  copy.append(top, sub, meta);

  const time = document.createElement("span");
  time.className = "time-ranking-value";
  time.innerHTML = `${formatMinutes(totalMinutes)}<small>${Math.round(totalMinutes / 60 * 10) / 10} HORAS</small>`;

  row.append(visual, copy, time);

  if (typeof onClick === "function") {
    row.addEventListener("click", onClick);
  }

  return row;
}

function renderPlayerTimeRanking() {
  if (!els.longestPlayersRanking) return;

  const data = getPlayerTimeRankingData();
  els.longestPlayersRanking.innerHTML = "";

  if (!data.length) {
    els.longestPlayersRanking.innerHTML =
      `<div class="time-ranking-empty">Ainda não existem participações suficientes para este ranking.</div>`;
    return;
  }

  data.forEach((item, index) => {
    const row = createTimeRankingRow({
      position: index + 1,
      title: safeText(item.player.name, "Player"),
      subtitle: "PLAYER DOSSIER",
      totalMinutes: item.totalMinutes,
      details: [
        `${item.episodeCount} EP${item.episodeCount === 1 ? "" : "S"}`,
        `${item.campaignCount} RPG${item.campaignCount === 1 ? "" : "S"}`
      ],
      imageUrl: item.player.avatarUrl,
      fallback: playerInitial(item.player),
      onClick: () => {
        switchView("players");
        openPlayerProfile(item.player.id);
      }
    });

    els.longestPlayersRanking.appendChild(row);
  });
}

function renderEpisodeTimeRanking() {
  if (!els.longestEpisodesRanking) return;

  const data = getEpisodeTimeRankingData();
  els.longestEpisodesRanking.innerHTML = "";

  if (!data.length) {
    els.longestEpisodesRanking.innerHTML =
      `<div class="time-ranking-empty">Ainda não existem episódios com duração registada.</div>`;
    return;
  }

  data.forEach((item, index) => {
    const episode = item.episode;
    const campaign = item.campaign;

    const row = createTimeRankingRow({
      position: index + 1,
      title: safeText(
        episode.title,
        `Episódio ${episode.number || "?"}`
      ),
      subtitle: `${safeText(campaign?.code, "ARQ")} // EP${String(episode.number || 0).padStart(2, "0")}`,
      totalMinutes: item.totalMinutes,
      details: [
        safeText(campaign?.title, "Arquivo"),
        `${item.playerCount} PLAYER${item.playerCount === 1 ? "" : "S"}`
      ],
      imageUrl: episode.imageUrl || episode.thumbnailUrl || campaign?.coverUrl || "",
      fallback: String(episode.number || "?"),
      onClick: () => openEpisodeFromPeople(episode)
    });

    els.longestEpisodesRanking.appendChild(row);
  });
}

function renderCharacterTimeRanking() {
  if (!els.longestCharactersRanking) return;

  const data = getCharacterTimeRankingData();
  els.longestCharactersRanking.innerHTML = "";

  if (!data.length) {
    els.longestCharactersRanking.innerHTML =
      `<div class="time-ranking-empty">Ainda não existem aparições de personagens suficientes.</div>`;
    return;
  }

  data.forEach((item, index) => {
    const row = createTimeRankingRow({
      position: index + 1,
      title: safeText(item.character.name, "Personagem"),
      subtitle: safeText(item.campaign?.title, "Sem arquivo"),
      totalMinutes: item.totalMinutes,
      details: [
        `${item.episodeCount} APARIÇÃO${item.episodeCount === 1 ? "" : "ÕES"}`,
        `PLAYER // ${safeText(item.player?.name, "—")}`
      ],
      imageUrl: item.character.imageUrl,
      fallback: safeText(item.character.name, "?"),
      onClick: () => openCharacterModal(item.character.id)
    });

    els.longestCharactersRanking.appendChild(row);
  });
}

function renderAdditionalTimeRankings() {
  renderPlayerTimeRanking();
  renderEpisodeTimeRanking();
  renderCharacterTimeRanking();
}

function renderRankings() {
  const data = getPublishedEpisodeRankingData();

  const best = data
    .filter(item => item.totalVotes > 0)
    .sort((a, b) =>
      b.dominantScore - a.dominantScore ||
      b.totalVotes - a.totalVotes ||
      b.legendaryVotes - a.legendaryVotes
    );

  const legendary = data
    .filter(item => item.legendaryVotes > 0)
    .sort((a, b) =>
      b.legendaryVotes - a.legendaryVotes ||
      b.totalVotes - a.totalVotes
    );

  const mostRated = data
    .filter(item => item.totalVotes > 0)
    .sort((a, b) =>
      b.totalVotes - a.totalVotes ||
      b.dominantScore - a.dominantScore
    );

  fillRankingList(
    els.bestEpisodesRanking,
    best,
    item =>
      `${dominantLabel(item.stats.winners)}<small>${item.totalVotes} relatório${item.totalVotes === 1 ? "" : "s"}</small>`
  );

  fillRankingList(
    els.legendaryRanking,
    legendary,
    item =>
      `✦ ${item.legendaryVotes}<small>${item.totalVotes} total</small>`
  );

  fillRankingList(
    els.mostRatedRanking,
    mostRated,
    item =>
      `${item.totalVotes}<small>${dominantLabel(item.stats.winners)}</small>`
  );

  renderRatingMap();
  renderCampaignDurationRanking();
  renderAdditionalTimeRankings();
}

function isCampaignVisible(campaign) {
  return campaign?.visible !== false;
}

function visibleCampaignsForCurrentUser() {
  return state.campaigns.filter(campaign => (
    isAdmin() || isCampaignVisible(campaign)
  ));
}

function ratingsForEpisode(episodeId) {
  return state.ratings.filter(rating => rating.episodeId === episodeId);
}

function myRatingObject(episodeId) {
  if (!state.user) return null;
  const ratingId = `${episodeId}_${state.user.uid}`;
  return state.ratings.find(rating => rating.id === ratingId) || null;
}

function ratingStats(episodeId) {
  const ratings = ratingsForEpisode(episodeId);
  const counts = {1:0,2:0,3:0,4:0,5:0,6:0};

  for (const rating of ratings) {
    if (counts[rating.score] !== undefined) {
      counts[rating.score] += 1;
    }
  }

  const max = Math.max(0, ...Object.values(counts));
  const winners = max === 0
    ? []
    : Object.entries(counts)
        .filter(([, count]) => count === max)
        .map(([score]) => Number(score));

  return { ratings, counts, max, winners };
}

function scoreLabel(score) {
  if (score === 6) return "✦ LENDÁRIA";
  if (!score) return "SEM CLASSIFICAÇÃO";
  return `${"★".repeat(score)} ${score}/6`;
}

function dominantLabel(winners) {
  if (!winners.length) return "SEM CLASSIFICAÇÃO";
  if (winners.length === 1) return scoreLabel(winners[0]);

  return `EMPATE // ${winners
    .map(score => score === 6 ? "✦" : `${score}★`)
    .join(" + ")}`;
}

function renderSession() {
  if (!state.user) {
    els.authBtn.textContent = "IDENTIFICAR-SE";
    els.sessionBadge.textContent = "ACESSO PÚBLICO";
    els.adminBtn.classList.add("hidden");
    syncMobileNavigation();
    return;
  }

  const name =
    state.profile?.displayName ||
    state.user.email ||
    "INVESTIGADOR";

  els.authBtn.textContent = "TERMINAR SESSÃO";

  if (isAdmin()) {
    els.sessionBadge.textContent = `ADMIN // ${name}`;
    els.adminBtn.classList.remove("hidden");
    syncMobileNavigation();
    return;
  }

  els.adminBtn.classList.add("hidden");

  if (state.profile?.status === "approved") {
    els.sessionBadge.textContent = `REVIEWER // ${name}`;
  } else if (state.profile?.status === "rejected") {
    els.sessionBadge.textContent = `ACESSO RECUSADO // ${name}`;
  } else {
    els.sessionBadge.textContent = `PENDENTE // ${name}`;
  }

  syncMobileNavigation();
}

function renderCampaignNav() {
  const query = state.search.toLowerCase().trim();

  const filtered = visibleCampaignsForCurrentUser().filter(campaign => {
    const haystack = `${campaign.title || ""} ${campaign.code || ""}`.toLowerCase();
    return !query || haystack.includes(query);
  });

  els.campaignNav.innerHTML = "";

  if (!filtered.length) {
    const p = document.createElement("p");
    p.className = "form-message";
    p.textContent = state.campaigns.length
      ? "Nenhum arquivo visível corresponde à pesquisa."
      : "Nenhum arquivo criado.";
    els.campaignNav.appendChild(p);
    return;
  }

  for (const campaign of filtered) {
    const button = document.createElement("button");
    button.type = "button";
    button.className =
      `campaign-item ${campaign.id === state.selectedCampaignId ? "active" : ""} ` +
      `${isCampaignVisible(campaign) ? "" : "hidden-archive"}`;

    const visibility = !isCampaignVisible(campaign)
      ? `<span class="campaign-visibility">OCULTO</span>`
      : "";

    const newEpisode = campaignHasNewEpisode(campaign.id)
      ? `<span class="new-ep-badge">NEW EP</span>`
      : "";

    button.innerHTML = `
      <span>DOSSIER // ${safeText(campaign.code)}</span>
      <strong></strong>
      ${visibility}
      ${newEpisode}
    `;

    button.querySelector("strong").textContent = safeText(campaign.title);

    button.addEventListener("click", () => {
      state.selectedCampaignId = campaign.id;
      renderAll();

      const section = document.querySelector(".archive-section");
      if (section) {
        window.scrollTo({
          top: section.offsetTop - 70,
          behavior: "smooth"
        });
      }
    });

    els.campaignNav.appendChild(button);
  }
}


const ADMIN_SECTION_META = {
  overview: ["FEATHER ADMIN // OVERVIEW", "Visão Geral", "Resumo do arquivo e atalhos para o trabalho mais comum."],
  archives: ["ARQUIVO // RPGs", "RPGs", "Cria, consulta, oculta ou elimina dossiers."],
  episodes: ["ARQUIVO // EPISÓDIOS", "Episódios", "Pesquisa, filtra, cria e edita todos os episódios."],
  people: ["COMUNIDADE // ELENCO", "Players & Personagens", "Perfis de players e personagens associados aos RPGs."],
  access: ["COMUNIDADE // ACESSOS", "Acessos", "Aprova, recusa e consulta contas Reviewer."],
  news: ["CONTEÚDO // NOVIDADES", "Novidades RPG", "Publica e gere comunicados oficiais."],
  lore: ["CONTEÚDO // FEATHER LORE", "Feather Lore", "Livros, capítulos e pronúncia."],
  lofi: ["CONTEÚDO // FEATHER LOFI", "Feather Lofi", "Estações e playlists dos RPGs."],
  arcade: ["EVENTOS // FEATHER ARCADE", "Feather Arcade", "Cria e edita as cartas colecionáveis dos RPGs."],
  awards: ["EVENTOS // MP AWARDS", "MP Awards", "Edições, categorias, nomeados, votos e resultados."]
};

function adminPanels() {
  return [
    els.adminOverviewPanel,
    els.episodeManagePanel,
    els.episodeForm,
    els.campaignForm,
    els.archiveManagePanel,
    els.peopleManagePanel,
    els.arcadeManagePanel,
    els.awardsManagePanel,
    els.loreManagePanel,
    els.lofiManagePanel,
    els.newsManagePanel,
    els.accessPanel
  ].filter(Boolean);
}

function activateAdminSection(section = "overview") {
  if (!isAdmin()) return;

  if (!ADMIN_SECTION_META[section]) section = "overview";
  state.adminSection = section;

  adminPanels().forEach(panel => panel.classList.add("hidden"));

  const panel = {
    overview: els.adminOverviewPanel,
    archives: els.archiveManagePanel,
    episodes: els.episodeManagePanel,
    people: els.peopleManagePanel,
    arcade: els.arcadeManagePanel,
    awards: els.awardsManagePanel,
    lore: els.loreManagePanel,
    lofi: els.lofiManagePanel,
    news: els.newsManagePanel,
    access: els.accessPanel
  }[section];

  panel?.classList.remove("hidden");

  document.querySelectorAll("[data-admin-section]").forEach(button => {
    button.classList.toggle("active", button.dataset.adminSection === section);
  });

  const [eyebrow, title, description] = ADMIN_SECTION_META[section];
  els.adminSectionEyebrow.textContent = eyebrow;
  els.adminSectionTitle.textContent = title;
  els.adminSectionDescription.textContent = description;

  if (section === "arcade") arcade.openAdmin();
  if (section === "overview") renderAdminDashboard();
  if (section === "archives") renderArchiveManagement();
  if (section === "episodes") renderAdminEpisodeManagement();

  if (section === "people") {
    renderPeopleManagement();
    renderAdminPeopleSubtab();
  }

  if (section === "awards") {
    renderAwardsManagement();
    renderAdminAwardsSubtab();
  }

  if (section === "lore") {
    renderLoreManagement();
    renderAdminLoreSubtab();
  }

  if (section === "lofi") renderLofiManagement();
  if (section === "news") renderNewsManagement();
  if (section === "access") renderAccessList();
}

function showAdminCreate(type) {
  if (!isAdmin()) return;

  if (type === "episode") {
    activateAdminSection("episodes");
    els.episodeManagePanel.classList.add("hidden");
    els.episodeForm.classList.remove("hidden");
    els.adminSectionEyebrow.textContent = "EPISÓDIOS // NOVO REGISTO";
    els.adminSectionTitle.textContent = "Novo Episódio";
    els.adminSectionDescription.textContent = "Cria o episódio, participantes, links e recap.";

    renderAdminCampaignOptions();
    renderParticipantEditor(
      els.episodeParticipantsEditor,
      els.episodeCampaign.value,
      []
    );
    return;
  }

  if (type === "campaign") {
    activateAdminSection("archives");
    els.archiveManagePanel.classList.add("hidden");
    els.campaignForm.classList.remove("hidden");
    els.adminSectionEyebrow.textContent = "RPGs // NOVO DOSSIER";
    els.adminSectionTitle.textContent = "Novo RPG";
    els.adminSectionDescription.textContent = "Cria um novo dossier do Feather Archive.";
  }
}

function renderAdminEpisodeCampaignFilter() {
  if (!els.adminEpisodeCampaignFilter) return;

  const current = state.adminEpisodeCampaignId;
  els.adminEpisodeCampaignFilter.innerHTML =
    '<option value="">TODOS OS RPGs</option>';

  [...state.campaigns]
    .sort((a, b) => (a.title || "").localeCompare(b.title || "", "pt"))
    .forEach(campaign => {
      const option = document.createElement("option");
      option.value = campaign.id;
      option.textContent =
        `${safeText(campaign.code)} — ${safeText(campaign.title)}`;
      els.adminEpisodeCampaignFilter.appendChild(option);
    });

  if (current) {
    els.adminEpisodeCampaignFilter.value = current;
  }
}

function adminEpisodeVisible(episode) {
  if (
    state.adminEpisodeCampaignId &&
    episode.campaignId !== state.adminEpisodeCampaignId
  ) {
    return false;
  }

  const query = state.adminEpisodeSearch.toLowerCase().trim();

  if (query) {
    const campaign = state.campaigns.find(
      item => item.id === episode.campaignId
    );

    const haystack =
      `${episode.title || ""} ${episode.number || ""} ${campaign?.title || ""} ${campaign?.code || ""}`.toLowerCase();

    if (!haystack.includes(query)) return false;
  }

  if (
    state.adminEpisodeFilter === "no-youtube" &&
    extractYouTubeId(episode.youtubeUrl)
  ) {
    return false;
  }

  if (
    state.adminEpisodeFilter === "no-recap" &&
    String(episode.recap || "").trim()
  ) {
    return false;
  }

  if (
    state.adminEpisodeFilter === "confidential" &&
    String(episode.status || "").toUpperCase() !== "CONFIDENCIAL"
  ) {
    return false;
  }

  return true;
}

function renderAdminEpisodeManagement() {
  if (!isAdmin() || !els.adminEpisodeManageList) return;

  renderAdminEpisodeCampaignFilter();

  const episodes = [...state.episodes]
    .filter(adminEpisodeVisible)
    .sort((a, b) => {
      const ca = state.campaigns.find(item => item.id === a.campaignId);
      const cb = state.campaigns.find(item => item.id === b.campaignId);

      return (ca?.title || "").localeCompare(cb?.title || "", "pt") ||
        Number(b.number || 0) - Number(a.number || 0);
    });

  els.adminEpisodeManageList.innerHTML = "";

  if (!episodes.length) {
    els.adminEpisodeManageList.innerHTML =
      '<div class="admin-empty">Nenhum episódio corresponde aos filtros.</div>';
    return;
  }

  for (const episode of episodes) {
    const campaign = state.campaigns.find(
      item => item.id === episode.campaignId
    );

    const hasYoutube = Boolean(extractYouTubeId(episode.youtubeUrl));
    const hasRecap = Boolean(String(episode.recap || "").trim());
    const players = normalizedParticipants(episode).length;

    const row = document.createElement("article");
    row.className = "admin-episode-row";

    row.innerHTML = `
      <div class="admin-episode-code">
        <span>${safeText(campaign?.code, "ARQ")}</span>
        <strong>EP${String(episode.number || 0).padStart(2, "0")}</strong>
      </div>

      <div class="admin-episode-info">
        <strong></strong>
        <small></small>

        <div class="admin-episode-tags">
          <span class="${hasYoutube ? "ok" : "warn"}">
            ${hasYoutube ? "YOUTUBE ✓" : "SEM YOUTUBE"}
          </span>
          <span class="${hasRecap ? "ok" : "warn"}">
            ${hasRecap ? "RECAP ✓" : "SEM RECAP"}
          </span>
          <span>${players} PLAYER${players === 1 ? "" : "S"}</span>
        </div>
      </div>

      <div class="admin-episode-actions">
        <button class="edit" type="button">EDITAR</button>
        <button class="delete" type="button">ELIMINAR</button>
      </div>
    `;

    row.querySelector(".admin-episode-info>strong").textContent =
      safeText(episode.title, `Episódio ${episode.number || "?"}`);

    row.querySelector(".admin-episode-info>small").textContent =
      `${safeText(campaign?.title, "Sem RPG")} // ${safeText(episode.duration, "SEM DURAÇÃO")} // ${safeText(episode.status, "ARQUIVADO")}`;

    row.querySelector(".edit").addEventListener("click", () => {
      openEditEpisode(episode);
    });

    row.querySelector(".delete").addEventListener("click", () => {
      deleteEpisode(episode);
    });

    els.adminEpisodeManageList.appendChild(row);
  }
}

function renderAdminPeopleSubtab() {
  const sub =
    state.adminPeopleSubtab === "characters"
      ? "characters"
      : "players";

  state.adminPeopleSubtab = sub;

  els.playerAdminCard?.classList.toggle("hidden", sub !== "players");
  els.characterAdminCard?.classList.toggle("hidden", sub !== "characters");

  document.querySelectorAll("[data-people-subtab]").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.peopleSubtab === sub
    );
  });
}

function renderAdminAwardsSubtab() {
  renderAwardsManagement();
}

function renderAdminLoreSubtab() {
  const valid = ["books", "chapters", "pronunciation"];
  const sub = valid.includes(state.adminLoreSubtab)
    ? state.adminLoreSubtab
    : "books";

  document.querySelectorAll("[data-lore-panel]").forEach(panel => {
    panel.classList.toggle(
      "hidden",
      panel.dataset.lorePanel !== sub
    );
  });

  document.querySelectorAll("[data-lore-subtab]").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.loreSubtab === sub
    );
  });
}

function renderAdminDashboard() {
  if (!isAdmin() || !els.adminOverviewPanel) return;

  const visibleCampaigns =
    state.campaigns.filter(isCampaignVisible).length;

  const totalMinutes =
    state.episodes.reduce(
      (sum, episode) =>
        sum + parseDurationMinutes(episode.duration),
      0
    );

  const pending =
    state.users.filter(
      user =>
        user.role !== "admin" &&
        (user.status || "pending") === "pending"
    ).length;

  els.adminStatCampaigns.textContent = state.campaigns.length;
  els.adminStatCampaignsMeta.textContent =
    `${visibleCampaigns} visíveis`;

  els.adminStatEpisodes.textContent = state.episodes.length;
  els.adminStatHours.textContent =
    `${Math.round(totalMinutes / 60 * 10) / 10}h registadas`;

  els.adminStatPlayers.textContent = state.players.length;
  els.adminStatCharacters.textContent =
    `${state.characters.length} personagens`;

  els.adminStatLoreBooks.textContent = state.loreBooks.length;
  els.adminStatLoreChapters.textContent =
    `${state.loreChapters.length} capítulos`;

  els.adminStatAwards.textContent = state.awardYears.length;
  els.adminStatPending.textContent = pending;

  const quality = [
    [
      "Episódios sem YouTube",
      state.episodes.filter(
        e => !extractYouTubeId(e.youtubeUrl)
      ).length,
      "no-youtube"
    ],
    [
      "Episódios sem recap",
      state.episodes.filter(
        e => !String(e.recap || "").trim()
      ).length,
      "no-recap"
    ],
    [
      "Episódios sem duração",
      state.episodes.filter(
        e => parseDurationMinutes(e.duration) <= 0
      ).length,
      "all"
    ],
    [
      "Episódios sem players",
      state.episodes.filter(
        e => normalizedParticipants(e).length === 0
      ).length,
      "all"
    ]
  ];

  els.adminAttentionList.innerHTML = "";

  quality.forEach(([label, count, filter]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className =
      `admin-attention-row ${count ? "warning" : "clean"}`;

    button.innerHTML = `
      <span>${label}</span>
      <strong>${count}</strong>
      <small>${count ? "REVER →" : "OK"}</small>
    `;

    button.addEventListener("click", () => {
      state.adminEpisodeFilter = filter;
      activateAdminSection("episodes");

      document
        .querySelectorAll("[data-episode-filter]")
        .forEach(item => {
          item.classList.toggle(
            "active",
            item.dataset.episodeFilter === filter
          );
        });
    });

    els.adminAttentionList.appendChild(button);
  });

  els.adminContentSummary.innerHTML = `
    <div><span>NOVIDADES</span><strong>${state.news?.length || 0}</strong></div>
    <div><span>ESTAÇÕES LOFI</span><strong>${state.lofiPlaylists?.length || 0}</strong></div>
    <div><span>LIVROS LORE</span><strong>${state.loreBooks.length}</strong></div>
    <div><span>CATEGORIAS AWARDS</span><strong>${state.awardCategories.length}</strong></div>
  `;
}

function renderAdminCampaignOptions() {
  const selects = [
    els.episodeCampaign,
    els.editEpisodeCampaign
  ].filter(Boolean);

  for (const select of selects) {
    const current = select.value;
    select.innerHTML = "";

    for (const campaign of state.campaigns) {
      const option = document.createElement("option");
      option.value = campaign.id;
      option.textContent =
        `${safeText(campaign.code)} — ${safeText(campaign.title)}` +
        `${isCampaignVisible(campaign) ? "" : " [OCULTO]"}`;
      select.appendChild(option);
    }

    if (current && state.campaigns.some(c => c.id === current)) {
      select.value = current;
    }
  }

  renderAdminEpisodeCampaignFilter();
}

function renderArchive() {
  const allowedCampaigns = visibleCampaignsForCurrentUser();

  if (
    state.selectedCampaignId &&
    !allowedCampaigns.some(c => c.id === state.selectedCampaignId)
  ) {
    state.selectedCampaignId = null;
  }

  const campaign =
    allowedCampaigns.find(c => c.id === state.selectedCampaignId);

  if (!campaign) {
    els.archiveCode.textContent = "DOSSIER // —";
    els.archiveTitle.textContent = "Seleciona um arquivo";
    els.archiveDescription.textContent = "Os registos disponíveis aparecerão aqui.";
    els.archiveMeta.textContent = "";
    els.episodeGrid.innerHTML = `
      <article class="empty-card">
        <span>SEM DOSSIER SELECIONADO</span>
        <p>Escolhe um arquivo no índice lateral.</p>
      </article>
    `;
    return;
  }

  const episodes = state.episodes
    .filter(episode => episode.campaignId === campaign.id)
    .sort((a,b) => Number(b.number || 0) - Number(a.number || 0));

  els.archiveCode.textContent = `DOSSIER // ${safeText(campaign.code)}`;
  els.archiveTitle.textContent = safeText(campaign.title);
  els.archiveDescription.textContent =
    safeText(campaign.description, "Arquivo de episódios registados.");

  const visibilityText =
    isCampaignVisible(campaign)
      ? "VISÍVEL"
      : "OCULTO";

  els.archiveMeta.innerHTML = `
    REGISTOS: <strong>${episodes.length}</strong><br>
    ARQUIVO: <strong>${visibilityText}</strong>
  `;

  els.episodeGrid.innerHTML = "";

  if (!episodes.length) {
    els.episodeGrid.innerHTML = `
      <article class="empty-card">
        <span>ARQUIVO SEM REGISTOS</span>
        <p>O administrador ainda não publicou episódios neste dossier.</p>
      </article>
    `;
    return;
  }

  for (const episode of episodes) {
    els.episodeGrid.appendChild(buildEpisodeCard(episode, campaign));
  }
}



function playerById(id) {
  return state.players.find(player => player.id === id) || null;
}

function characterById(id) {
  return state.characters.find(character => character.id === id) || null;
}

function normalizedParticipants(episode) {
  return Array.isArray(episode?.participants)
    ? episode.participants
        .map(item => ({
          playerId: String(item?.playerId || ""),
          characterId: String(item?.characterId || "")
        }))
        .filter(item => item.playerId)
    : [];
}

function episodeHasPlayer(episode, playerId) {
  return normalizedParticipants(episode).some(item => item.playerId === playerId);
}

function episodeHasCharacter(episode, characterId) {
  return normalizedParticipants(episode).some(item => item.characterId === characterId);
}

function publicEpisodesForPeople() {
  const allowed = new Set(visibleCampaignsForCurrentUser().map(campaign => campaign.id));
  return state.episodes.filter(episode => allowed.has(episode.campaignId));
}

function playerEpisodes(playerId) {
  return publicEpisodesForPeople().filter(episode => episodeHasPlayer(episode, playerId));
}

function characterEpisodes(characterId) {
  return publicEpisodesForPeople().filter(episode => episodeHasCharacter(episode, characterId));
}

function parseDurationMinutes(value) {
  const text = String(value || "").toLowerCase().trim();
  if (!text) return 0;
  let total = 0;
  const hours = text.match(/(\d+(?:[.,]\d+)?)\s*h/);
  const minutes = text.match(/(\d+)\s*m/);
  if (hours) total += Math.round(Number(hours[1].replace(',', '.')) * 60);
  if (minutes) total += Number(minutes[1]);
  if (!hours && !minutes && /^\d+$/.test(text)) total = Number(text);
  return Number.isFinite(total) ? total : 0;
}

function formatMinutes(total) {
  const minutes = Math.max(0, Math.round(Number(total) || 0));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}

function playerInitial(player) {
  return safeText(player?.name, "?").charAt(0).toUpperCase();
}

function playerAvatarHtml(player, className = "") {
  const url = safeHttpUrl(player?.avatarUrl);
  if (url) return `<img class="${className}" src="${url}" alt="${safeText(player?.name, "Player")}">`;
  return `<span class="${className} player-avatar-fallback">${playerInitial(player)}</span>`;
}

function openEpisodeFromPeople(episode) {
  if (!episode) return;
  state.selectedCampaignId = episode.campaignId;
  switchView("archive");
  renderAll();
  setTimeout(() => {
    const card = document.querySelector(`[data-episode-id="${episode.id}"]`);
    if (card) card.scrollIntoView({behavior:"smooth", block:"center"});
  }, 90);
}

function renderPlayersDirectory() {
  els.playersGrid.innerHTML = "";
  const players = [...state.players].sort((a,b) => (a.name || "").localeCompare(b.name || "", "pt"));
  els.playersDirectoryMeta.textContent = `${players.length} PLAYER${players.length === 1 ? "" : "S"}`;

  if (!players.length) {
    els.playersGrid.innerHTML = `<div class="players-empty">Ainda não existem perfis de players.</div>`;
    return;
  }

  for (const player of players) {
    const episodes = playerEpisodes(player.id);
    const campaignIds = new Set(episodes.map(ep => ep.campaignId));
    const chars = state.characters.filter(char => char.playerId === player.id && (!char.campaignId || campaignIds.has(char.campaignId) || isAdmin()));
    const card = document.createElement("button");
    card.type = "button";
    card.className = "player-card";
    const banner = safeHttpUrl(player.bannerUrl);
    if (banner) card.style.setProperty("--player-banner", `url("${banner.replace(/\"/g, '%22')}")`);
    card.innerHTML = `
      <div class="player-card-banner"></div>
      <div class="player-card-body">
        <div class="player-card-avatar">${playerAvatarHtml(player)}</div>
        <div class="player-card-copy">
          <span>PLAYER DOSSIER</span>
          <strong></strong>
          <small>${episodes.length} EP • ${campaignIds.size} RPG${campaignIds.size === 1 ? "" : "S"} • ${chars.length} PERSONAGEN${chars.length === 1 ? "" : "S"}</small>
        </div>
      </div>`;
    card.querySelector("strong").textContent = safeText(player.name, "Player");
    card.addEventListener("click", () => openPlayerProfile(player.id));
    els.playersGrid.appendChild(card);
  }
}

function openPlayerProfile(playerId) {
  state.selectedPlayerId = playerId;
  renderPlayerProfile();
  els.playersDirectoryPanel.classList.add("hidden");
  els.playerProfilePanel.classList.remove("hidden");
  window.scrollTo({top:0, behavior:"smooth"});
}

function closePlayerProfile() {
  state.selectedPlayerId = null;
  els.playerProfilePanel.classList.add("hidden");
  els.playersDirectoryPanel.classList.remove("hidden");
  window.scrollTo({top:0, behavior:"smooth"});
}

function renderPlayerProfile() {
  const player = playerById(state.selectedPlayerId);
  if (!player) {
    closePlayerProfile();
    return;
  }

  const episodes = playerEpisodes(player.id);
  const allowedCampaigns = new Map(visibleCampaignsForCurrentUser().map(c => [c.id, c]));
  const campaignIds = [...new Set(episodes.map(ep => ep.campaignId))];
  const chars = state.characters
    .filter(char => char.playerId === player.id && (!char.campaignId || allowedCampaigns.has(char.campaignId)))
    .sort((a,b) => (a.name || "").localeCompare(b.name || "", "pt"));
  const totalMinutes = episodes.reduce((sum, ep) => sum + parseDurationMinutes(ep.duration), 0);

  const cover = els.playerProfileHero.querySelector(".player-profile-cover");
  const banner = safeHttpUrl(player.bannerUrl);
  cover.style.backgroundImage = banner
    ? `linear-gradient(90deg, rgba(13,12,10,.18), rgba(13,12,10,.72)), url("${banner.replace(/\"/g, '%22')}")`
    : "linear-gradient(135deg,#2a2117,#12100d 55%,#201510)";

  els.playerProfileAvatar.innerHTML = playerAvatarHtml(player);
  els.playerProfileName.textContent = safeText(player.name, "Player");
  els.playerProfileCode.textContent = `PLAYER DOSSIER // ${String(player.id || "").slice(0,6).toUpperCase()}`;
  els.playerProfileBio.textContent = safeText(player.bio, "Sem biografia registada.");

  els.playerProfileStats.innerHTML = `
    <div><span>ARQUIVOS</span><strong>${campaignIds.length}</strong></div>
    <div><span>EPISÓDIOS</span><strong>${episodes.length}</strong></div>
    <div><span>PERSONAGENS</span><strong>${chars.length}</strong></div>
    <div><span>TEMPO EM EPISÓDIOS</span><strong>${formatMinutes(totalMinutes)}</strong></div>`;

  els.playerCharactersGrid.innerHTML = "";
  if (!chars.length) {
    els.playerCharactersGrid.innerHTML = `<div class="people-empty-inline">Nenhuma personagem associada.</div>`;
  } else {
    for (const character of chars) {
      const campaign = state.campaigns.find(c => c.id === character.campaignId);
      const epCount = characterEpisodes(character.id).length;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "player-character-card";
      const image = safeHttpUrl(character.imageUrl);
      btn.innerHTML = `
        <div class="player-character-image">${image ? `<img src="${image}" alt="">` : `<span>${safeText(character.name,"?").charAt(0)}</span>`}</div>
        <div><strong></strong><span>${safeText(campaign?.title, "Sem arquivo")}</span><small>${epCount} EP${epCount === 1 ? "" : "S"}</small></div>`;
      btn.querySelector("strong").textContent = safeText(character.name);
      btn.addEventListener("click", () => openCharacterModal(character.id));
      els.playerCharactersGrid.appendChild(btn);
    }
  }

  els.playerCampaignsList.innerHTML = "";
  if (!campaignIds.length) {
    els.playerCampaignsList.innerHTML = `<div class="people-empty-inline">Ainda não participou em nenhum arquivo publicado.</div>`;
  } else {
    const rows = campaignIds
      .map(id => ({campaign: allowedCampaigns.get(id), count: episodes.filter(ep => ep.campaignId === id).length}))
      .filter(item => item.campaign)
      .sort((a,b) => b.count - a.count);
    for (const item of rows) {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "player-campaign-row";
      row.innerHTML = `<span>${safeText(item.campaign.code)}</span><strong></strong><small>${item.count} EP${item.count === 1 ? "" : "S"}</small>`;
      row.querySelector("strong").textContent = safeText(item.campaign.title);
      row.addEventListener("click", () => {
        state.selectedCampaignId = item.campaign.id;
        switchView("archive");
        renderAll();
      });
      els.playerCampaignsList.appendChild(row);
    }
  }

  els.playerEpisodesList.innerHTML = "";
  const sortedEpisodes = [...episodes].sort((a,b) => {
    const ad = String(a.date || ""); const bd = String(b.date || "");
    if (ad !== bd) return bd.localeCompare(ad);
    if (a.campaignId !== b.campaignId) return String(a.campaignId).localeCompare(String(b.campaignId));
    return Number(b.number || 0) - Number(a.number || 0);
  });
  if (!sortedEpisodes.length) {
    els.playerEpisodesList.innerHTML = `<div class="people-empty-inline">Nenhuma participação registada.</div>`;
  } else {
    for (const episode of sortedEpisodes) {
      const campaign = allowedCampaigns.get(episode.campaignId);
      const participant = normalizedParticipants(episode).find(p => p.playerId === player.id);
      const character = characterById(participant?.characterId);
      const row = document.createElement("button");
      row.type = "button";
      row.className = "player-episode-row";
      row.innerHTML = `
        <span class="player-episode-code">${safeText(campaign?.code,"ARQ")}-${String(episode.number || 0).padStart(3,"0")}</span>
        <span class="player-episode-main"><strong></strong><small>${character ? `COMO ${safeText(character.name).toUpperCase()}` : "PERSONAGEM NÃO REGISTADA"}</small></span>
        <span class="player-episode-date">${formatDate(episode.date)}</span>`;
      row.querySelector("strong").textContent = safeText(episode.title, `Episódio ${episode.number || "?"}`);
      row.addEventListener("click", () => openEpisodeFromPeople(episode));
      els.playerEpisodesList.appendChild(row);
    }
  }
}

function renderPlayersView() {
  renderPlayersDirectory();
  if (state.selectedPlayerId && playerById(state.selectedPlayerId)) {
    els.playersDirectoryPanel.classList.add("hidden");
    els.playerProfilePanel.classList.remove("hidden");
    renderPlayerProfile();
  } else {
    els.playersDirectoryPanel.classList.remove("hidden");
    els.playerProfilePanel.classList.add("hidden");
  }
}

function openCharacterModal(characterId) {
  const character = characterById(characterId);
  if (!character) return;

  const player = playerById(character.playerId);
  const campaign = state.campaigns.find(c => c.id === character.campaignId);
  const episodes = characterEpisodes(character.id)
    .sort((a,b) => Number(a.number || 0) - Number(b.number || 0));

  const image = safeHttpUrl(character.imageUrl);

  els.characterModalPortrait.innerHTML = image
    ? `<img src="${image}" alt="${safeText(character.name)}">`
    : `<span>${safeText(character.name, "?").charAt(0)}</span>`;

  els.characterModalCode.textContent =
    `${safeText(campaign?.title, "SEM ARQUIVO").toUpperCase()} // ${safeText(campaign?.code, "ARQ")}`;

  els.characterModalName.textContent = safeText(character.name);
  els.characterModalDescription.textContent =
    safeText(character.description, "Sem descrição registada.");

  const firstEpisode = episodes[0];

  els.characterModalMeta.innerHTML = `
    <div>
      <span>PLAYER</span>
      <strong>${safeText(player?.name, "—")}</strong>
    </div>
    <div>
      <span>ARQUIVO</span>
      <strong>${safeText(campaign?.title, "—")}</strong>
    </div>
    <div>
      <span>PRIMEIRA APARIÇÃO</span>
      <strong>${firstEpisode
        ? `EP${String(firstEpisode.number || 0).padStart(2, "0")}`
        : "—"}</strong>
    </div>`;

  els.characterModalEpisodes.innerHTML = episodes.length
    ? `<span>EPISÓDIOS // ${episodes.length} APARIÇÕES</span>`
    : `<div class="people-empty-inline">Ainda sem aparições registadas.</div>`;

  for (const episode of episodes) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.innerHTML = `
      <small>EP${String(episode.number || 0).padStart(2, "0")}</small>
      <strong>${safeText(episode.title, `Episódio ${episode.number || "?"}`)}</strong>`;
    btn.addEventListener("click", () => {
      closeModal(els.characterModal);
      openEpisodeFromPeople(episode);
    });
    els.characterModalEpisodes.appendChild(btn);
  }

  openModal(els.characterModal);
}

function currentParticipantsFromEditor(container) {
  if (!container) return [];
  return [...container.querySelectorAll(".participant-editor-row")]
    .filter(row => row.querySelector("input[type=checkbox]")?.checked)
    .map(row => ({
      playerId: row.dataset.playerId,
      characterId: row.querySelector("select")?.value || ""
    }));
}

function renderParticipantEditor(container, campaignId, participants = []) {
  if (!container) return;
  const selectedMap = new Map((participants || []).map(item => [String(item.playerId), String(item.characterId || "")]));
  container.innerHTML = "";
  const players = [...state.players].sort((a,b) => (a.name||"").localeCompare(b.name||"", "pt"));
  if (!players.length) {
    container.innerHTML = `<div class="participant-editor-empty">Cria primeiro os perfis dos players na aba PLAYERS / PERSONAGENS.</div>`;
    return;
  }
  for (const player of players) {
    const row = document.createElement("div");
    row.className = "participant-editor-row";
    row.dataset.playerId = player.id;
    const checked = selectedMap.has(player.id);
    const chars = state.characters.filter(char => char.playerId === player.id && (!campaignId || char.campaignId === campaignId));
    row.innerHTML = `
      <label class="participant-player-check">
        <input type="checkbox" ${checked ? "checked" : ""} />
        <span class="participant-mini-avatar">${playerAvatarHtml(player)}</span>
        <strong></strong>
      </label>
      <select ${checked ? "" : "disabled"}>
        <option value="">SEM PERSONAGEM / NÃO DEFINIDA</option>
      </select>`;
    row.querySelector("strong").textContent = safeText(player.name);
    const select = row.querySelector("select");
    for (const character of chars) {
      const option = document.createElement("option");
      option.value = character.id;
      option.textContent = character.name;
      select.appendChild(option);
    }
    if (selectedMap.get(player.id) && chars.some(char => char.id === selectedMap.get(player.id))) {
      select.value = selectedMap.get(player.id);
    }
    row.querySelector("input").addEventListener("change", event => {
      select.disabled = !event.target.checked;
    });
    container.appendChild(row);
  }
}

function refreshCreateParticipantEditor() {
  const current = currentParticipantsFromEditor(els.episodeParticipantsEditor);
  renderParticipantEditor(els.episodeParticipantsEditor, els.episodeCampaign.value, current);
}

function renderPeopleAdminOptions() {
  if (!els.characterPlayerSelect || !els.characterCampaignSelect) return;
  const currentPlayer = els.characterPlayerSelect.value;
  const currentCampaign = els.characterCampaignSelect.value;
  els.characterPlayerSelect.innerHTML = "";
  for (const player of [...state.players].sort((a,b)=>(a.name||"").localeCompare(b.name||"","pt"))) {
    const option = document.createElement("option"); option.value = player.id; option.textContent = player.name; els.characterPlayerSelect.appendChild(option);
  }
  if (currentPlayer && state.players.some(p => p.id === currentPlayer)) els.characterPlayerSelect.value = currentPlayer;
  els.characterCampaignSelect.innerHTML = "";
  for (const campaign of state.campaigns) {
    const option = document.createElement("option"); option.value = campaign.id; option.textContent = `${safeText(campaign.code)} — ${safeText(campaign.title)}`; els.characterCampaignSelect.appendChild(option);
  }
  if (currentCampaign && state.campaigns.some(c => c.id === currentCampaign)) els.characterCampaignSelect.value = currentCampaign;
  els.characterSaveBtn.disabled = !state.players.length || !state.campaigns.length;
}

function resetPlayerForm() {
  els.playerForm.reset(); els.playerEditId.value = ""; els.playerFormTitle.textContent = "Novo Player"; els.playerSaveBtn.textContent = "CRIAR PLAYER"; els.playerCancelEditBtn.classList.add("hidden"); els.playerFormMessage.textContent = "";
}

function resetCharacterForm() {
  els.characterForm.reset(); els.characterEditId.value = ""; els.characterFormTitle.textContent = "Nova Personagem"; els.characterSaveBtn.textContent = "CRIAR PERSONAGEM"; els.characterCancelEditBtn.classList.add("hidden"); els.characterFormMessage.textContent = ""; renderPeopleAdminOptions();
}

function editPlayer(player) {
  els.playerEditId.value = player.id; els.playerNameInput.value = player.name || ""; els.playerAvatarInput.value = player.avatarUrl || ""; els.playerBannerInput.value = player.bannerUrl || ""; els.playerBioInput.value = player.bio || ""; els.playerFormTitle.textContent = "Editar Player"; els.playerSaveBtn.textContent = "GUARDAR PLAYER"; els.playerCancelEditBtn.classList.remove("hidden");
}

function editCharacter(character) {
  renderPeopleAdminOptions(); els.characterEditId.value = character.id; els.characterNameInput.value = character.name || ""; els.characterPlayerSelect.value = character.playerId || ""; els.characterCampaignSelect.value = character.campaignId || ""; els.characterImageInput.value = character.imageUrl || ""; els.characterDescriptionInput.value = character.description || ""; els.characterFormTitle.textContent = "Editar Personagem"; els.characterSaveBtn.textContent = "GUARDAR PERSONAGEM"; els.characterCancelEditBtn.classList.remove("hidden");
}

function renderPeopleManagement() {
  if (!isAdmin()) return;
  renderPeopleAdminOptions();
  els.playerManageList.innerHTML = "";
  for (const player of [...state.players].sort((a,b)=>(a.name||"").localeCompare(b.name||"","pt"))) {
    const row = document.createElement("div"); row.className = "people-manage-row";
    row.innerHTML = `<div class="people-manage-avatar">${playerAvatarHtml(player)}</div><div class="people-manage-copy"><strong></strong><small>${playerEpisodes(player.id).length} EP • ${state.characters.filter(c=>c.playerId===player.id).length} PERSONAGENS</small></div><div class="people-manage-actions"><button type="button" class="edit">EDITAR</button><button type="button" class="delete">ELIMINAR</button></div>`;
    row.querySelector("strong").textContent = player.name; row.querySelector(".edit").addEventListener("click",()=>editPlayer(player)); row.querySelector(".delete").addEventListener("click",()=>deletePlayer(player)); els.playerManageList.appendChild(row);
  }
  if (!state.players.length) els.playerManageList.innerHTML = `<div class="people-empty-inline">Nenhum player criado.</div>`;

  els.characterManageList.innerHTML = "";
  for (const character of [...state.characters].sort((a,b)=>(a.name||"").localeCompare(b.name||"","pt"))) {
    const player = playerById(character.playerId); const campaign = state.campaigns.find(c=>c.id===character.campaignId); const image = safeHttpUrl(character.imageUrl);
    const row = document.createElement("div"); row.className = "people-manage-row";
    row.innerHTML = `<div class="people-manage-avatar character">${image?`<img src="${image}" alt="">`:`<span>${safeText(character.name,"?").charAt(0)}</span>`}</div><div class="people-manage-copy"><strong></strong><small>${safeText(player?.name,"SEM PLAYER")} • ${safeText(campaign?.code,"SEM RPG")}</small></div><div class="people-manage-actions"><button type="button" class="edit">EDITAR</button><button type="button" class="delete">ELIMINAR</button></div>`;
    row.querySelector("strong").textContent = character.name; row.querySelector(".edit").addEventListener("click",()=>editCharacter(character)); row.querySelector(".delete").addEventListener("click",()=>deleteCharacter(character)); els.characterManageList.appendChild(row);
  }
  if (!state.characters.length) els.characterManageList.innerHTML = `<div class="people-empty-inline">Nenhuma personagem criada.</div>`;
}

async function deleteCharacter(character) {
  if (!isAdmin() || !confirm(`Eliminar a personagem "${character.name}"?\n\nAs participações dos players serão mantidas, mas deixam de indicar esta personagem.`)) return;
  try {
    const affected = state.episodes.filter(ep => episodeHasCharacter(ep, character.id));
    for (const episode of affected) {
      const participants = normalizedParticipants(episode).map(item => item.characterId === character.id ? {...item, characterId:""} : item);
      await updateDoc(doc(db,"episodes",episode.id), {participants, updatedAt:serverTimestamp(), updatedBy:state.user.uid});
    }
    await commitDeletes([doc(db,"characters",character.id)]);
    showToast("PERSONAGEM ELIMINADA.");
  } catch(error) { console.error(error); showToast("ERRO // Não foi possível eliminar a personagem."); }
}

async function deletePlayer(player) {
  if (!isAdmin()) return;
  const eps = state.episodes.filter(ep => episodeHasPlayer(ep, player.id));
  const chars = state.characters.filter(char => char.playerId === player.id);
  if (!confirm(`Eliminar o player "${player.name}"?\n\nIsto remove ${chars.length} personagem(ns) associada(s) e a participação em ${eps.length} episódio(s).`)) return;
  try {
    for (const episode of eps) {
      const participants = normalizedParticipants(episode).filter(item => item.playerId !== player.id);
      await updateDoc(doc(db,"episodes",episode.id), {participants, updatedAt:serverTimestamp(), updatedBy:state.user.uid});
    }
    await commitDeletes([...chars.map(char=>doc(db,"characters",char.id)), doc(db,"players",player.id)]);
    if (state.selectedPlayerId === player.id) state.selectedPlayerId = null;
    showToast("PLAYER ELIMINADO.");
  } catch(error) { console.error(error); showToast("ERRO // Não foi possível eliminar o player."); }
}

function renderEpisodeParticipants(node, episode) {
  const wrap = node.querySelector(".episode-participants");
  const list = node.querySelector(".episode-participants-list");
  const participants = normalizedParticipants(episode).filter(item => playerById(item.playerId));
  if (!wrap || !list || !participants.length) return;
  wrap.classList.remove("hidden"); list.innerHTML = "";
  for (const item of participants) {
    const player = playerById(item.playerId); const character = characterById(item.characterId);
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "episode-participant-chip";
    btn.innerHTML = `<span class="episode-participant-avatar">${playerAvatarHtml(player)}</span><span><strong></strong><small></small></span>`;
    btn.querySelector("strong").textContent = safeText(player.name); btn.querySelector("small").textContent = character ? safeText(character.name) : "Player";
    btn.addEventListener("click", () => { switchView("players"); openPlayerProfile(player.id); });
    list.appendChild(btn);
  }
}

function reviewShareUrl(ratingId) {
  const url = new URL(location.href);
  url.hash = "";
  url.search = "";
  url.searchParams.set("share", ratingId);
  return url.href;
}

function shareContextForRating(rating) {
  if (!rating) return null;

  const episode = state.episodes.find(item => item.id === rating.episodeId);
  if (!episode) return null;

  const campaign = state.campaigns.find(item => item.id === episode.campaignId);
  if (!campaign || (!isCampaignVisible(campaign) && !isAdmin())) return null;

  return { rating, episode, campaign };
}

function wrapCanvasText(ctx, text, maxWidth) {
  const clean = String(text || "").trim();
  if (!clean) return [];

  const words = clean.split(/\s+/);
  const lines = [];
  let current = "";

  for (const word of words) {
    const attempt = current ? `${current} ${word}` : word;
    if (ctx.measureText(attempt).width <= maxWidth || !current) {
      current = attempt;
    } else {
      lines.push(current);
      current = word;
    }
  }

  if (current) lines.push(current);
  return lines;
}

function drawTrackedText(ctx, text, x, y, spacing = 4) {
  let cursor = x;
  for (const char of String(text || "")) {
    ctx.fillText(char, cursor, y);
    cursor += ctx.measureText(char).width + spacing;
  }
}

async function createStoryCard(context) {
  const { rating, episode, campaign } = context;
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");

  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, "#171410");
  bg.addColorStop(.5, "#0f0e0c");
  bg.addColorStop(1, "#090807");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // grain / dossier lines
  ctx.globalAlpha = .13;
  ctx.strokeStyle = "#c6ab70";
  ctx.lineWidth = 1;
  for (let y = 110; y < 1810; y += 48) {
    ctx.beginPath();
    ctx.moveTo(70, y);
    ctx.lineTo(1010, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // red evidence stripe
  ctx.fillStyle = "#8f2d29";
  ctx.fillRect(0, 0, 18, canvas.height);

  ctx.strokeStyle = "#534838";
  ctx.lineWidth = 3;
  ctx.strokeRect(62, 62, 956, 1796);

  // header
  ctx.fillStyle = "#d7c299";
  ctx.font = "700 28px ui-monospace, Consolas, monospace";
  drawTrackedText(ctx, "FEATHER ARCHIVE", 100, 150, 5);

  ctx.fillStyle = "#756958";
  ctx.font = "700 18px ui-monospace, Consolas, monospace";
  drawTrackedText(ctx, "RELATÓRIO DE INVESTIGADOR // STORY", 100, 198, 3);

  ctx.strokeStyle = "#564b3a";
  ctx.beginPath();
  ctx.moveTo(100, 240);
  ctx.lineTo(980, 240);
  ctx.stroke();

  // campaign / episode
  ctx.fillStyle = "#a23a32";
  ctx.font = "800 22px ui-monospace, Consolas, monospace";
  drawTrackedText(ctx, safeText(campaign.code, "ARQ"), 100, 335, 5);

  ctx.fillStyle = "#f0e4cf";
  ctx.font = "500 68px Georgia, serif";
  const campaignLines = wrapCanvasText(ctx, safeText(campaign.title), 820).slice(0, 2);
  let y = 420;
  for (const line of campaignLines) {
    ctx.fillText(line, 100, y);
    y += 78;
  }

  ctx.fillStyle = "#8f8575";
  ctx.font = "700 21px ui-monospace, Consolas, monospace";
  const epCode = `${safeText(campaign.code, "ARQ")}-${String(episode.number || 0).padStart(3, "0")}`;
  drawTrackedText(ctx, epCode, 100, y + 26, 3);

  ctx.fillStyle = "#d6c7ad";
  ctx.font = "500 38px Georgia, serif";
  const titleLines = wrapCanvasText(ctx, safeText(episode.title, "Sem título"), 820).slice(0, 2);
  y += 88;
  for (const line of titleLines) {
    ctx.fillText(line, 100, y);
    y += 48;
  }

  // score block
  const scoreTop = 710;
  ctx.fillStyle = rating.score === 6 ? "#c99a45" : "#b5483e";
  ctx.fillRect(100, scoreTop, 880, 235);

  ctx.fillStyle = "#140f0b";
  ctx.font = "800 24px ui-monospace, Consolas, monospace";
  drawTrackedText(ctx, "CLASSIFICAÇÃO", 145, scoreTop + 60, 4);

  ctx.font = "700 92px Georgia, serif";
  ctx.fillText(rating.score === 6 ? "✦ LENDÁRIA" : `${"★".repeat(rating.score || 0)}`, 145, scoreTop + 160);

  if (rating.score !== 6) {
    ctx.font = "800 25px ui-monospace, Consolas, monospace";
    ctx.fillText(`${rating.score}/6`, 820, scoreTop + 158);
  }

  // review quote
  ctx.fillStyle = "#8f8575";
  ctx.font = "700 20px ui-monospace, Consolas, monospace";
  drawTrackedText(ctx, "OPINIÃO REGISTADA", 100, 1055, 4);

  const reason = String(rating.reason || "").trim() || "Classificação registada sem comentário escrito.";
  ctx.fillStyle = "#eee3d1";
  ctx.font = "500 42px Georgia, serif";
  const reviewLines = wrapCanvasText(ctx, `“${reason}”`, 820).slice(0, 10);
  y = 1135;
  for (const line of reviewLines) {
    ctx.fillText(line, 100, y);
    y += 58;
  }

  // reviewer footer
  const footerY = 1690;
  ctx.strokeStyle = "#564b3a";
  ctx.beginPath();
  ctx.moveTo(100, footerY - 55);
  ctx.lineTo(980, footerY - 55);
  ctx.stroke();

  ctx.fillStyle = "#b74b42";
  ctx.font = "800 20px ui-monospace, Consolas, monospace";
  drawTrackedText(ctx, "RELATÓRIO POR", 100, footerY, 4);

  ctx.fillStyle = "#f0e4cf";
  ctx.font = "500 48px Georgia, serif";
  ctx.fillText(safeText(rating.displayName, "Investigador"), 100, footerY + 70);

  ctx.fillStyle = "#746959";
  ctx.font = "700 17px ui-monospace, Consolas, monospace";
  drawTrackedText(ctx, "FEATHER STUDIOS // FEATHER ARCHIVE", 100, 1810, 3);

  return canvas;
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error("Não foi possível gerar a imagem."));
    }, "image/png", 0.96);
  });
}

async function prepareShareReview(context, { fromQr = false } = {}) {
  if (!context) return;

  state.activeShareContext = context;
  state.activeShareBlob = null;

  const { rating, episode, campaign } = context;
  const shareUrl = reviewShareUrl(rating.id);

  els.shareReviewCode.textContent =
    `${safeText(campaign.code, "ARQ")}-${String(episode.number || 0).padStart(3, "0")} // ${safeText(rating.displayName, "INVESTIGADOR")}`;

  els.shareReviewIntro.textContent = fromQr
    ? "O teu Story Card está pronto. Partilha-o através do menu do telemóvel e escolhe Instagram Stories."
    : "Digitaliza o código com o telemóvel para preparar esta review para os Stories.";

  els.shareReviewStatus.textContent = "A preparar Story Card...";
  els.shareQrCode.innerHTML = "";

  if (window.QRCode) {
    new window.QRCode(els.shareQrCode, {
      text: shareUrl,
      width: 210,
      height: 210,
      colorDark: "#15120e",
      colorLight: "#f1e7d4",
      correctLevel: window.QRCode.CorrectLevel.M
    });
  } else {
    els.shareQrCode.textContent = "QR indisponível";
  }

  const canvas = await createStoryCard(context);
  els.shareStoryPreview.src = canvas.toDataURL("image/png");
  state.activeShareBlob = await canvasToBlob(canvas);
  els.shareReviewStatus.textContent = "Story Card pronto // 1080 × 1920";

  openModal(els.shareReviewModal);

  if (fromQr) {
    document.body.classList.add("share-opened-from-qr");
  }
}

async function openShareReview(ratingId, options = {}) {
  const rating = state.ratings.find(item => item.id === ratingId);
  const context = shareContextForRating(rating);

  if (!context) {
    if (options.fromQr) showToast("REVIEW NÃO ENCONTRADA OU INDISPONÍVEL.");
    return false;
  }

  await prepareShareReview(context, options);
  return true;
}

async function nativeShareReview() {
  const context = state.activeShareContext;
  const blob = state.activeShareBlob;
  if (!context || !blob) return;

  const fileName = `feather-review-${safeText(context.campaign.code, "arquivo").toLowerCase()}-ep${String(context.episode.number || 0).padStart(2, "0")}.png`;
  const file = new File([blob], fileName, { type: "image/png" });
  const shareData = {
    title: "Feather Archive — Review",
    text: `${safeText(context.campaign.title)} — EP${String(context.episode.number || 0).padStart(2, "0")}`,
    files: [file]
  };

  try {
    if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
      await navigator.share(shareData);
      els.shareReviewStatus.textContent = "Partilha aberta. Escolhe Instagram / Stories no teu telemóvel.";
    } else {
      downloadShareReview();
      els.shareReviewStatus.textContent = "O navegador não suporta partilha direta. Guardámos o Story Card para poderes publicar no Instagram.";
    }
  } catch (error) {
    if (error?.name !== "AbortError") {
      console.error("[FEATHER] Falha ao partilhar review:", error);
      els.shareReviewStatus.textContent = "Não foi possível abrir a partilha. Podes guardar o Story Card manualmente.";
    }
  }
}

function downloadShareReview() {
  const context = state.activeShareContext;
  const blob = state.activeShareBlob;
  if (!context || !blob) return;

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `feather-review-${safeText(context.campaign.code, "arquivo").toLowerCase()}-ep${String(context.episode.number || 0).padStart(2, "0")}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

async function maybeOpenSharedReview() {
  if (state.shareHandled || !state.shareRatingId) return;
  if (!state.ratings.length || !state.episodes.length || !state.campaigns.length) return;

  const opened = await openShareReview(state.shareRatingId, { fromQr: true });
  state.shareHandled = true;

  if (!opened) {
    const url = new URL(location.href);
    url.searchParams.delete("share");
    history.replaceState({}, "", url.href);
  }
}

function buildEpisodeCard(episode, campaign) {
  const node = els.template.content.cloneNode(true);
  const card = node.querySelector(".episode-card");
  const img = node.querySelector(".episode-image");

  card.dataset.episodeId = episode.id;

  const code =
    `${safeText(campaign.code, "ARQ")}-` +
    `${String(episode.number || 0).padStart(3, "0")}`;

  const fallbackImage =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" width="900" height="500">
        <rect width="100%" height="100%" fill="#191713"/>
        <text x="50%" y="50%" fill="#6f6658" font-family="monospace"
          font-size="30" text-anchor="middle">${code}</text>
      </svg>
    `);

  img.src = episode.imageUrl || fallbackImage;
  img.alt = `Imagem do episódio ${episode.number || ""}`;

  img.onerror = () => {
    img.onerror = null;
    img.src = fallbackImage;
  };

  node.querySelector(".episode-status").textContent =
    safeText(episode.status, "ARQUIVADO");

  const newBadge = node.querySelector(".episode-new-badge");
  if (isNewEpisode(episode)) {
    newBadge.classList.remove("hidden");
  }

  node.querySelector(".episode-file-number").textContent = code;

  node.querySelector(".episode-kicker").textContent =
    `REGISTO Nº ${String(episode.number || 0).padStart(2, "0")}`;

  node.querySelector(".episode-title").textContent =
    safeText(episode.title, `Episódio ${episode.number || "?"}`);

  node.querySelector(".episode-synopsis").textContent =
    safeText(episode.synopsis, "Sem resumo registado.");

  const youtubeLink = safeHttpUrl(episode.youtubeUrl);
  const youtubeButton = node.querySelector(".episode-youtube");

  if (youtubeLink) {
    youtubeButton.href = youtubeLink;
    youtubeButton.classList.remove("hidden");
  }

  node.querySelector(".episode-date").textContent =
    formatDate(episode.date);

  node.querySelector(".episode-duration").textContent =
    safeText(episode.duration);

  renderEpisodeParticipants(node, episode);

  const stats = ratingStats(episode.id);

  node.querySelector(".episode-votes").textContent =
    String(stats.ratings.length);

  node.querySelector(".dominant-rating").textContent =
    dominantLabel(stats.winners);

  node.querySelector(".rating-caption").textContent =
    stats.ratings.length
      ? `${stats.max} voto${stats.max === 1 ? "" : "s"} na classificação dominante`
      : "Ainda não existem avaliações.";

  const distribution = node.querySelector(".distribution");
  const maxCount = Math.max(1, ...Object.values(stats.counts));

  for (const score of [6,5,4,3,2,1]) {
    const row = document.createElement("div");
    row.className = "dist-row";

    const percentage =
      (stats.counts[score] / maxCount) * 100;

    row.innerHTML = `
      <span class="dist-label">
        ${score === 6 ? "✦ LENDÁRIA" : `${"★".repeat(score)} ${score}`}
      </span>
      <span class="dist-track">
        <span class="dist-fill" style="width:${percentage}%"></span>
      </span>
      <span class="dist-count">${stats.counts[score]}</span>
    `;

    distribution.appendChild(row);
  }

  const mine = myRatingObject(episode.id);
  const myScore = mine?.score ?? null;

  const hint = node.querySelector(".vote-hint");
  const reasonInput = node.querySelector(".rating-reason-input");
  const saveReasonBtn = node.querySelector(".save-reason-btn");
  const shareReviewBtn = node.querySelector(".share-review-btn");

  reasonInput.value = mine?.reason || "";

  if (!state.user) {
    hint.textContent = "Identificação necessária para avaliar.";
  } else if (!isApproved()) {
    hint.textContent =
      state.profile?.status === "rejected"
        ? "Acesso recusado pelo administrador."
        : "Pedido pendente de aprovação.";
  } else if (myScore) {
    hint.textContent =
      `Avaliação atual: ${myScore === 6 ? "LENDÁRIA" : `${myScore}/6`}`;
  } else {
    hint.textContent = "Seleciona uma classificação.";
  }

  const buttons = node.querySelector(".rating-buttons");

  for (let score = 1; score <= 6; score += 1) {
    const button = document.createElement("button");
    button.type = "button";

    button.className =
      `rating-btn ${score === 6 ? "legendary" : ""} ` +
      `${myScore === score ? "active" : ""}`;

    button.title =
      score === 6
        ? "Estrela Lendária (6)"
        : `${score} estrela${score === 1 ? "" : "s"}`;

    button.textContent = score === 6 ? "✦" : "★";
    button.disabled = !canRate();

    button.addEventListener("click", async () => {
      await submitRating(
        episode.id,
        score,
        reasonInput.value
      );
    });

    buttons.appendChild(button);
  }

  reasonInput.disabled = !canRate();
  saveReasonBtn.disabled = !canRate();

  if (mine?.score && shareReviewBtn) {
    shareReviewBtn.classList.remove("hidden");
    shareReviewBtn.addEventListener("click", async () => {
      await openShareReview(mine.id);
    });
  }

  saveReasonBtn.addEventListener("click", async () => {
    const current = myRatingObject(episode.id);

    if (!current?.score) {
      showToast("ESCOLHE PRIMEIRO UMA NOTA.");
      return;
    }

    await submitRating(
      episode.id,
      current.score,
      reasonInput.value
    );
  });

  if (!state.user) {
    card.querySelector(".your-report")?.addEventListener("click", event => {
      if (!event.target.closest("textarea")) {
        openModal(els.authModal);
      }
    });
  }

  const communityList =
    node.querySelector(".community-reviews-list");

  const reviewsWithReason =
    stats.ratings
      .filter(rating => String(rating.reason || "").trim())
      .sort((a,b) => {
        const aTime = a.updatedAt?.seconds || 0;
        const bTime = b.updatedAt?.seconds || 0;
        return bTime - aTime;
      });

  if (!reviewsWithReason.length) {
    communityList.innerHTML = `
      <div class="no-review-reasons">
        Ainda ninguém escreveu o motivo da sua nota.
      </div>
    `;
  } else {
    for (const rating of reviewsWithReason) {
      const entry = document.createElement("article");
      entry.className = "review-entry";

      const name =
        rating.displayName ||
        "Investigador";

      entry.innerHTML = `
        <div class="review-entry-head">
          <strong></strong>
          <span class="review-score"></span>
        </div>
        <p></p>
      `;

      entry.querySelector("strong").textContent = name;
      entry.querySelector(".review-score").textContent =
        rating.score === 6
          ? "✦ LENDÁRIA"
          : `${"★".repeat(rating.score || 0)} ${rating.score || "?"}/6`;

      entry.querySelector("p").textContent =
        rating.reason || "";

      communityList.appendChild(entry);
    }
  }

  const adminActions =
    card.querySelector(".episode-admin-actions");

  if (isAdmin() && adminActions) {
    adminActions.classList.remove("hidden");

    adminActions.querySelector(".edit")?.addEventListener("click", () => {
      openEditEpisode(episode);
    });

    adminActions.querySelector(".delete")?.addEventListener("click", () => {
      deleteEpisode(episode);
    });
  }

  return node;
}

function openEditEpisode(episode) {
  if (!isAdmin()) return;

  renderAdminCampaignOptions();

  els.editEpisodeId.value = episode.id;
  els.editEpisodeCampaign.value = episode.campaignId || "";
  els.editEpisodeNumber.value = Number(episode.number || 1);
  els.editEpisodeDate.value = episode.date || "";
  els.editEpisodeName.value = episode.title || "";
  els.editEpisodeDuration.value = episode.duration || "";
  els.editEpisodeStatus.value = episode.status || "ARQUIVADO";
  els.editEpisodeSynopsis.value = episode.synopsis || "";
  els.editEpisodeRecap.value = episode.recap || "";
  els.editEpisodeImageUrl.value = episode.imageUrl || "";
  els.editEpisodeYoutubeUrl.value = episode.youtubeUrl || "";
  renderParticipantEditor(els.editEpisodeParticipantsEditor, episode.campaignId, normalizedParticipants(episode));
  els.editEpisodeMessage.textContent = "";

  openModal(els.editEpisodeModal);
}

async function commitDeletes(refs) {
  const chunkSize = 400;

  for (let i = 0; i < refs.length; i += chunkSize) {
    const batch = writeBatch(db);

    for (const ref of refs.slice(i, i + chunkSize)) {
      batch.delete(ref);
    }

    await batch.commit();
  }
}

async function deleteEpisode(episode) {
  if (!isAdmin()) return;

  const label =
    episode.title ||
    `Episódio ${episode.number || "?"}`;

  const confirmed = window.confirm(
    `Eliminar "${label}"?\n\nIsto também elimina as avaliações deste episódio e não pode ser desfeito.`
  );

  if (!confirmed) return;

  try {
    showToast("A ELIMINAR EPISÓDIO...");

    const refs = [
      ...ratingsForEpisode(episode.id)
        .map(rating => doc(db, "ratings", rating.id)),
      doc(db, "episodes", episode.id)
    ];

    await commitDeletes(refs);
    showToast("EPISÓDIO ELIMINADO.");
  } catch (error) {
    console.error("[FEATHER] Erro ao eliminar episódio:", error);
    showToast("ERRO // Não foi possível eliminar o episódio.");
  }
}

async function deleteCampaign(campaign) {
  if (!isAdmin()) return;

  const relatedEpisodes =
    state.episodes.filter(
      episode => episode.campaignId === campaign.id
    );

  const relatedEpisodeIds =
    new Set(
      relatedEpisodes.map(episode => episode.id)
    );

  const relatedRatings =
    state.ratings.filter(
      rating => relatedEpisodeIds.has(rating.episodeId)
    );

  const confirmed = window.confirm(
    `Eliminar o arquivo "${campaign.title}"?\n\n` +
    `Isto vai eliminar ${relatedEpisodes.length} episódio(s) e ` +
    `${relatedRatings.length} avaliação(ões).\n\n` +
    `Esta ação não pode ser desfeita.`
  );

  if (!confirmed) return;

  try {
    showToast("A ELIMINAR ARQUIVO...");

    const relatedCharacters = state.characters.filter(character => character.campaignId === campaign.id);

    const refs = [
      ...relatedRatings.map(rating => doc(db, "ratings", rating.id)),
      ...relatedEpisodes.map(episode => doc(db, "episodes", episode.id)),
      ...relatedCharacters.map(character => doc(db, "characters", character.id)),
      doc(db, "campaigns", campaign.id)
    ];

    await commitDeletes(refs);

    if (state.selectedCampaignId === campaign.id) {
      state.selectedCampaignId = null;
    }

    showToast("ARQUIVO ELIMINADO.");
  } catch (error) {
    console.error("[FEATHER] Erro ao eliminar arquivo:", error);
    showToast("ERRO // Não foi possível eliminar o arquivo.");
  }
}

async function toggleCampaignVisibility(campaign) {
  if (!isAdmin()) return;

  try {
    const nextVisible =
      !isCampaignVisible(campaign);

    await updateDoc(
      doc(db, "campaigns", campaign.id),
      {
        visible: nextVisible,
        updatedAt: serverTimestamp(),
        updatedBy: state.user.uid
      }
    );

    showToast(
      nextVisible
        ? "ARQUIVO AGORA ESTÁ VISÍVEL."
        : "ARQUIVO OCULTADO DO SITE."
    );
  } catch (error) {
    console.error("[FEATHER] Erro ao alterar visibilidade:", error);
    showToast("ERRO // Não foi possível alterar a visibilidade.");
  }
}

function renderArchiveManagement() {
  if (!isAdmin()) return;

  els.archiveManageList.innerHTML = "";

  if (!state.campaigns.length) {
    els.archiveManageList.innerHTML =
      `<div class="empty-access">Nenhum arquivo criado.</div>`;
    return;
  }

  const sorted =
    [...state.campaigns].sort(
      (a,b) =>
        (a.title || "").localeCompare(
          b.title || "",
          "pt"
        )
    );

  for (const campaign of sorted) {
    const row =
      document.createElement("div");

    row.className =
      "archive-manage-row";

    row.innerHTML = `
      <div class="archive-manage-main">
        <strong></strong>
        <small></small>
      </div>

      <div class="archive-manage-actions">
        <button class="archive-manage-btn visibility" type="button"></button>
        <button class="archive-manage-btn delete" type="button">ELIMINAR</button>
      </div>
    `;

    row.querySelector("strong").textContent =
      `${safeText(campaign.code)} — ${safeText(campaign.title)}`;

    row.querySelector("small").textContent =
      isCampaignVisible(campaign)
        ? "ESTADO: VISÍVEL"
        : "ESTADO: OCULTO";

    const visibilityBtn =
      row.querySelector(".visibility");

    visibilityBtn.textContent =
      isCampaignVisible(campaign)
        ? "OCULTAR"
        : "TORNAR VISÍVEL";

    visibilityBtn.addEventListener("click", () => {
      toggleCampaignVisibility(campaign);
    });

    row.querySelector(".delete").addEventListener("click", () => {
      deleteCampaign(campaign);
    });

    els.archiveManageList.appendChild(row);
  }
}

function renderAccessList() {
  if (!isAdmin()) return;

  const pending =
    state.users.filter(
      user =>
        user.role !== "admin" &&
        (user.status || "pending") === "pending"
    );

  const list =
    state.showAllUsers
      ? state.users.filter(user => user.role !== "admin")
      : pending;

  els.pendingCount.textContent =
    String(pending.length);

  els.pendingCount.classList.toggle(
    "hidden",
    pending.length === 0
  );

  els.showAllUsersBtn.textContent =
    state.showAllUsers
      ? "VER PENDENTES"
      : "VER TODOS";

  els.accessList.innerHTML = "";

  if (!list.length) {
    els.accessList.innerHTML = `
      <div class="empty-access">
        ${
          state.showAllUsers
            ? "Nenhuma conta Reviewer criada."
            : "Nenhum pedido pendente. Tudo limpo. ✅"
        }
      </div>
    `;
    return;
  }

  const sorted =
    [...list].sort(
      (a,b) =>
        (a.displayName || "").localeCompare(
          b.displayName || "",
          "pt"
        )
    );

  for (const user of sorted) {
    const status =
      user.status || "pending";

    const row =
      document.createElement("div");

    row.className =
      "access-row";

    row.innerHTML = `
      <div class="access-identity">
        <strong></strong>
        <small></small>
        <span class="access-status ${status}">
          ${
            status === "approved"
              ? "APROVADO"
              : status === "rejected"
                ? "RECUSADO"
                : "PENDENTE"
          }
        </span>
      </div>

      <div class="access-actions"></div>
    `;

    row.querySelector("strong").textContent =
      safeText(user.displayName, "Sem nome");

    row.querySelector("small").textContent =
      safeText(user.email, `UID: ${user.id}`);

    const actions =
      row.querySelector(".access-actions");

    if (status !== "approved") {
      const approve =
        document.createElement("button");

      approve.type = "button";
      approve.className =
        "access-action approve";
      approve.textContent =
        "APROVAR";

      approve.addEventListener("click", () => {
        updateAccess(
          user.id,
          "approved"
        );
      });

      actions.appendChild(approve);
    }

    if (status !== "rejected") {
      const reject =
        document.createElement("button");

      reject.type = "button";
      reject.className =
        "access-action reject";
      reject.textContent =
        "RECUSAR";

      reject.addEventListener("click", () => {
        updateAccess(
          user.id,
          "rejected"
        );
      });

      actions.appendChild(reject);
    }

    els.accessList.appendChild(row);
  }
}

function renderAll() {
  const available =
    visibleCampaignsForCurrentUser();

  if (
    !state.selectedCampaignId &&
    available.length
  ) {
    state.selectedCampaignId =
      available[0].id;
  }

  renderSession();
  renderCampaignNav();
  renderAdminCampaignOptions();
  renderArchive();
  renderArchiveManagement();
  renderAccessList();
  renderPeopleManagement();
  renderAwardsManagement();
  renderLoreManagement();
  renderLofiManagement();
  renderNewsManagement();
  renderAdminEpisodeManagement();
  renderAdminDashboard();

  if (isAdmin()) {
    renderAdminPeopleSubtab();
    renderAdminAwardsSubtab();
    renderAdminLoreSubtab();
  }
  renderLatestNews();
  renderNewsView();
  renderLofiView();
  renderLoreView();
  renderAwardsView();
  renderRankings();
  renderPlayersView();

  if (state.currentView === "cinema") {
    renderCinema();
  }

  maybeOpenSharedReview();
}

function startProfileListener(user) {
  if (state.profileUnsubscribe) {
    state.profileUnsubscribe();
    state.profileUnsubscribe = null;
  }

  if (!user) {
    state.profile = null;
    startUsersListener();
    startAwardsDataListeners();
    startAwardVotesListener();
    renderAll();
    return;
  }

  state.profileUnsubscribe =
    onSnapshot(
      doc(db, "users", user.uid),
      snapshot => {
        state.profile =
          snapshot.exists()
            ? snapshot.data()
            : null;

        console.log(
          "[FEATHER] PERFIL:",
          state.profile
        );

        startUsersListener();
        startAwardsDataListeners();
        startAwardVotesListener();
        renderAll();
      },
      error => {
        console.error(
          "[FEATHER] Erro ao ler perfil:",
          error
        );

        state.profile = null;
        startUsersListener();
        renderAll();

        showToast(
          "ERRO AO LER PERFIL // Abre F12 → Console"
        );
      }
    );
}

function startUsersListener() {
  if (state.usersUnsubscribe) {
    state.usersUnsubscribe();
    state.usersUnsubscribe = null;
  }

  if (!isAdmin()) {
    state.users = [];
    return;
  }

  state.usersUnsubscribe =
    onSnapshot(
      collection(db, "users"),
      snapshot => {
        state.users =
          snapshot.docs.map(
            item => ({
              id: item.id,
              ...item.data()
            })
          );

        renderAccessList();
      },
      error => {
        console.error(
          "[FEATHER] Erro ao ler utilizadores:",
          error
        );

        showToast(
          "ERRO // Não foi possível ler os pedidos de acesso."
        );
      }
    );
}

async function updateAccess(userId, status) {
  if (!isAdmin()) return;

  try {
    await updateDoc(
      doc(db, "users", userId),
      {
        status,
        reviewedAt: serverTimestamp(),
        reviewedBy: state.user.uid
      }
    );

    showToast(
      status === "approved"
        ? "ACESSO APROVADO // REVIEWER ATIVO"
        : "PEDIDO DE ACESSO RECUSADO"
    );
  } catch (error) {
    console.error(
      "[FEATHER] Erro ao atualizar acesso:",
      error
    );

    showToast(
      "ERRO // Não foi possível alterar o acesso."
    );
  }
}

async function submitRating(episodeId, score, reason = "") {
  if (!state.user) {
    openModal(els.authModal);
    return;
  }

  if (!canRate()) {
    showToast(
      state.profile?.status === "rejected"
        ? "ACESSO RECUSADO // Não podes avaliar."
        : "PEDIDO PENDENTE // Aguarda aprovação do administrador."
    );
    return;
  }

  const cleanReason =
    String(reason || "")
      .trim()
      .slice(0, 800);

  const displayName =
    state.profile?.displayName ||
    state.user.email ||
    "Investigador";

  try {
    const ratingId =
      `${episodeId}_${state.user.uid}`;

    await setDoc(
      doc(db, "ratings", ratingId),
      {
        episodeId,
        score,
        reason: cleanReason,
        displayName,
        updatedAt: serverTimestamp()
      }
    );

    showToast(
      cleanReason
        ? "AVALIAÇÃO E MOTIVO GUARDADOS."
        : score === 6
          ? "CLASSIFICAÇÃO LENDÁRIA GUARDADA ✦"
          : `AVALIAÇÃO ATUALIZADA // ${score}/6`
    );
  } catch (error) {
    console.error(
      "[FEATHER] Erro ao guardar avaliação:",
      error
    );

    showToast(
      "ERRO // Não foi possível guardar a avaliação."
    );
  }
}



const arcade = createArcade({
  app,
  user: () => state.user,
  isAdmin: () => isAdmin(),
  campaigns: () => state.campaigns,
  login: () => openModal(els.authModal),
  toast: showToast,
  configured
});
els.arcadeBtn.addEventListener("click", () => switchView("arcade"));

els.ratingMapCampaignSelect.addEventListener("change", () => {
  state.selectedRatingMapCampaignId = els.ratingMapCampaignSelect.value || null;
  renderRatingMap();
});


els.cinemaBtn.addEventListener("click", () => {
  switchView("cinema");
});

els.awardsBtn.addEventListener("click", () => {
  switchView("awards");
});

els.loreBtn.addEventListener("click", () => {
  switchView("lore");
});

els.lofiBtn.addEventListener("click", () => {
  switchView("lofi");
});

els.newsBtn.addEventListener("click", () => {
  switchView("news");
});

els.cinemaCampaignSelect.addEventListener("change", () => {
  state.selectedCinemaCampaignId =
    els.cinemaCampaignSelect.value || null;

  state.selectedCinemaEpisodeId = null;

  clearCinemaPlayer();
  renderCinemaEpisodeOptions();
});

els.cinemaEpisodeSelect.addEventListener("change", () => {
  state.selectedCinemaEpisodeId =
    els.cinemaEpisodeSelect.value || null;

  clearCinemaPlayer();
});

els.cinemaPlayBtn.addEventListener("click", () => {
  requestCinemaEpisodeStart();
});

els.cinemaPrevBtn.addEventListener("click", () => {
  const id =
    els.cinemaPrevBtn.dataset.episodeId;

  if (id) {
    requestCinemaEpisodeStart(id);
  }
});

els.cinemaNextBtn.addEventListener("click", () => {
  const id =
    els.cinemaNextBtn.dataset.episodeId;

  if (id) {
    requestCinemaEpisodeStart(id);
  }
});

els.cinemaRecapReadBtn.addEventListener("click", showPendingCinemaRecap);
els.cinemaRecapSkipBtn.addEventListener("click", skipPendingCinemaRecap);
els.cinemaRecapStartBtn.addEventListener("click", startPendingCinemaEpisodeAfterRecap);


els.homeLink.addEventListener("click", event => {
  event.preventDefault();
  switchView("archive");
});

els.playersBtn.addEventListener("click", () => {
  state.selectedPlayerId = null;
  switchView("players");
});

els.playersBackBtn.addEventListener("click", closePlayerProfile);

els.rankingsBtn.addEventListener("click", () => {
  switchView("rankings");
});


els.mobileMenuBtn.addEventListener(
  "click",
  toggleMobileNavigation
);

els.mobileNavCloseBtn.addEventListener(
  "click",
  closeMobileNavigation
);

document
  .querySelectorAll("[data-mobile-view]")
  .forEach(button => {
    button.addEventListener("click", () => {
      switchView(button.dataset.mobileView);
    });
  });

els.mobileAuthBtn.addEventListener("click", () => {
  closeMobileNavigation();
  els.authBtn.click();
});

els.mobileAdminBtn.addEventListener("click", () => {
  closeMobileNavigation();

  if (isAdmin()) {
    els.adminBtn.click();
  }
});

els.twitchBtn.addEventListener("click", () => {
  switchView("live");
});

els.liveChatToggleBtn.addEventListener("click", toggleLiveChat);
els.liveChatCloseBtn.addEventListener("click", () => setLiveChatVisible(false));
els.liveTheaterBtn.addEventListener("click", toggleLiveTheaterMode);

document.addEventListener("keydown", event => {
  if (
    event.key === "Escape" &&
    els.mobileNav &&
    !els.mobileNav.classList.contains("hidden")
  ) {
    closeMobileNavigation();
  }

  if (
    event.key === "Escape" &&
    state.currentView === "live" &&
    state.liveTheaterMode
  ) {
    setLiveTheaterMode(false);
  }
});

$$(".returnArchiveBtn").forEach(button => {
  button.addEventListener("click", () => {
    switchView("archive");
  });
});

els.authBtn.addEventListener("click", async () => {
  if (!configured()) {
    showToast(
      "CONFIGURA PRIMEIRO O firebase-config.js"
    );
    return;
  }

  if (state.user) {
    await signOut(auth);
  } else {
    openModal(els.authModal);
  }
});

els.adminBtn.addEventListener("click", () => {
  state.showAllUsers = false;
  refreshCreateParticipantEditor();
  openModal(els.adminModal);
  activateAdminSection(state.adminSection || "overview");
  renderAdminDashboard();
});

els.loginForm.addEventListener("submit", async event => {
  event.preventDefault();

  els.loginMessage.textContent =
    "A autenticar...";

  try {
    await signInWithEmailAndPassword(
      auth,
      els.emailInput.value.trim(),
      els.passwordInput.value
    );

    els.loginMessage.textContent = "";
    els.loginForm.reset();
    closeModal(els.authModal);

    showToast(
      "IDENTIFICAÇÃO CONFIRMADA."
    );
  } catch (error) {
    console.error(
      "[FEATHER] Erro de login:",
      error
    );

    els.loginMessage.textContent =
      "Credenciais inválidas ou acesso indisponível.";
  }
});

els.registerForm.addEventListener("submit", async event => {
  event.preventDefault();

  const displayName =
    els.registerName.value.trim();

  const email =
    els.registerEmail.value.trim();

  const password =
    els.registerPassword.value;

  const password2 =
    els.registerPassword2.value;

  if (displayName.length < 2) {
    els.registerMessage.textContent =
      "Escolhe um nick com pelo menos 2 caracteres.";
    return;
  }

  if (password !== password2) {
    els.registerMessage.textContent =
      "As palavras-passe não são iguais.";
    return;
  }

  els.registerMessage.textContent =
    "A criar identificação...";

  try {
    const credential =
      await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

    await setDoc(
      doc(
        db,
        "users",
        credential.user.uid
      ),
      {
        displayName,
        email,
        role: "reviewer",
        status: "pending",
        createdAt: serverTimestamp()
      }
    );

    els.registerForm.reset();
    els.registerMessage.textContent = "";
    closeModal(els.authModal);

    showToast(
      "PEDIDO ENVIADO // Aguarda aprovação do administrador."
    );
  } catch (error) {
    console.error(
      "[FEATHER] Erro ao criar conta:",
      error
    );

    if (
      error.code ===
      "auth/email-already-in-use"
    ) {
      els.registerMessage.textContent =
        "Já existe uma conta com esse email.";
    } else if (
      error.code ===
      "auth/weak-password"
    ) {
      els.registerMessage.textContent =
        "A palavra-passe é demasiado fraca.";
    } else {
      els.registerMessage.textContent =
        "Não foi possível criar a identificação.";
    }
  }
});

$$("[data-auth-tab]").forEach(tab => {
  tab.addEventListener("click", () => {
    $$("[data-auth-tab]").forEach(
      item =>
        item.classList.toggle(
          "active",
          item === tab
        )
    );

    const login =
      tab.dataset.authTab === "login";

    els.loginForm.classList.toggle(
      "hidden",
      !login
    );

    els.registerForm.classList.toggle(
      "hidden",
      login
    );
  });
});

els.searchInput.addEventListener("input", () => {
  state.search =
    els.searchInput.value;
  renderCampaignNav();
});


els.shareNativeBtn?.addEventListener("click", nativeShareReview);
els.shareDownloadBtn?.addEventListener("click", downloadShareReview);

$$("[data-close]").forEach(button => {
  button.addEventListener("click", () => {
    closeModal(
      document.getElementById(
        button.dataset.close
      )
    );

    if (button.dataset.close === "cinemaRecapModal") {
      resetCinemaRecapModalState();
    }
  });
});

$$(".modal").forEach(modal => {
  modal.addEventListener("click", event => {
    if (event.target === modal) {
      closeModal(modal);

      if (modal === els.cinemaRecapModal) {
        resetCinemaRecapModalState();
      }
    }
  });
});

document.querySelectorAll("[data-admin-section]").forEach(button => {
  button.addEventListener("click", () => {
    activateAdminSection(button.dataset.adminSection);
  });
});

document.querySelectorAll("[data-admin-section-jump]").forEach(button => {
  button.addEventListener("click", () => {
    activateAdminSection(button.dataset.adminSectionJump);
  });
});

document.querySelectorAll("[data-admin-create]").forEach(button => {
  button.addEventListener("click", () => {
    showAdminCreate(button.dataset.adminCreate);
  });
});

els.adminNewEpisodeBtn.addEventListener("click", () => {
  showAdminCreate("episode");
});

els.adminCancelEpisodeCreate.addEventListener("click", () => {
  activateAdminSection("episodes");
});

els.adminNewCampaignBtn.addEventListener("click", () => {
  showAdminCreate("campaign");
});

els.adminCancelCampaignCreate.addEventListener("click", () => {
  activateAdminSection("archives");
});

els.adminEpisodeCampaignFilter.addEventListener("change", () => {
  state.adminEpisodeCampaignId =
    els.adminEpisodeCampaignFilter.value;

  renderAdminEpisodeManagement();
});

els.adminEpisodeSearch.addEventListener("input", () => {
  state.adminEpisodeSearch =
    els.adminEpisodeSearch.value;

  renderAdminEpisodeManagement();
});

document.querySelectorAll("[data-episode-filter]").forEach(button => {
  button.addEventListener("click", () => {
    state.adminEpisodeFilter =
      button.dataset.episodeFilter;

    document.querySelectorAll("[data-episode-filter]").forEach(item => {
      item.classList.toggle("active", item === button);
    });

    renderAdminEpisodeManagement();
  });
});

document.querySelectorAll("[data-people-subtab]").forEach(button => {
  button.addEventListener("click", () => {
    state.adminPeopleSubtab =
      button.dataset.peopleSubtab;

    renderAdminPeopleSubtab();
  });
});

document.querySelectorAll("[data-lore-subtab]").forEach(button => {
  button.addEventListener("click", () => {
    state.adminLoreSubtab =
      button.dataset.loreSubtab;

    renderAdminLoreSubtab();
  });
});

document.addEventListener("keydown", event => {
  if (
    event.key === "Escape" &&
    els.awardsEditorOverlay &&
    !els.awardsEditorOverlay.classList.contains("hidden")
  ) {
    closeAwardsEditorDialog();
  }
});

els.awardsCopyEditionBtn.addEventListener("click", () => {
  const year =
    awardYearById(els.awardsCopyEditionBtn.dataset.yearId) ||
    ensureAwardsYearSelection();

  if (year) {
    copyAwardsYearText(year, "auto");
  }
});

els.awardYearCancelBtn.addEventListener("click", () => {
  resetAwardYearForm();
  closeAwardsEditorDialog();
});

els.awardCategoryCancelBtn.addEventListener("click", () => {
  resetAwardCategoryForm();
  closeAwardsEditorDialog();
});

els.awardNomineeCancelBtn.addEventListener("click", () => {
  resetAwardNomineeForm();
  closeAwardsEditorDialog();
});

els.awardsEditorOverlayClose.addEventListener("click", closeAwardsEditorDialog);

els.awardsEditorOverlay.addEventListener("click", event => {
  if (event.target === els.awardsEditorOverlay) {
    closeAwardsEditorDialog();
  }
});

els.awardsNewYearBtn.addEventListener("click", () => {
  openAwardsEditorDialog("year");
});

els.awardsEditorEditYearBtn.addEventListener("click", () => {
  const year = awardYearById(state.adminAwardsYearId);
  if (year) openAwardsEditorDialog("year", year);
});

els.awardsEditorDeleteYearBtn.addEventListener("click", () => {
  const year = awardYearById(state.adminAwardsYearId);
  if (year) deleteAwardYear(year);
});

els.awardsEditorCopyNomineesBtn.addEventListener("click", () => {
  const year = awardYearById(state.adminAwardsYearId);
  if (year) copyAwardsYearText(year, "nominees");
});

els.awardsEditorCopyResultsBtn.addEventListener("click", () => {
  const year = awardYearById(state.adminAwardsYearId);
  if (year) copyAwardsYearText(year, "results");
});

els.awardsNewCategoryBtn.addEventListener("click", () => {
  if (!state.adminAwardsYearId) return;
  openAwardsEditorDialog("category");
});

els.awardsEditorEditCategoryBtn.addEventListener("click", () => {
  const category = awardCategoryById(state.adminAwardsCategoryId);
  if (category) openAwardsEditorDialog("category", category);
});

els.awardsEditorDeleteCategoryBtn.addEventListener("click", () => {
  const category = awardCategoryById(state.adminAwardsCategoryId);
  if (category) deleteAwardCategory(category);
});

els.awardsNewNomineeBtn.addEventListener("click", () => {
  if (!state.adminAwardsCategoryId) return;
  openAwardsEditorDialog("nominee");
});

els.awardNomineeCategorySelect.addEventListener(
  "change",
  syncAwardNomineeManualVotesField
);

els.awardYearForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!isAdmin()) return;

  const yearNumber = Number(els.awardYearInput.value);
  const status = els.awardYearStatus.value;
  const publicValue = status !== "hidden";

  if (!Number.isInteger(yearNumber) || yearNumber < 2023 || yearNumber > 2100) {
    els.awardYearMessage.textContent = "Indica um ano válido.";
    return;
  }

  const duplicate = state.awardYears.find(
    item =>
      Number(item.year) === yearNumber &&
      item.id !== els.awardYearEditId.value
  );

  if (duplicate) {
    els.awardYearMessage.textContent = "Já existe uma edição para esse ano.";
    return;
  }

  try {
    els.awardYearMessage.textContent = "A guardar edição...";

    const data = {
      year: yearNumber,
      status,
      public: publicValue,
      ceremonyDate: els.awardYearDateInput.value.trim() || "10 DEZEMBRO",
      updatedAt: serverTimestamp(),
      updatedBy: state.user.uid
    };

    if (els.awardYearEditId.value) {
      const previous = awardYearById(els.awardYearEditId.value);

      await updateDoc(
        doc(db, "awardYears", els.awardYearEditId.value),
        data
      );

      if (previous && previous.public !== publicValue) {
        await syncAwardYearPublicState(previous.id, publicValue);
      }

      if (
        status === "closed" ||
        status === "results"
      ) {
        await snapshotAutomaticAwardVotesForYear(
          previous?.id || els.awardYearEditId.value
        );
      }

      showToast(`MP AWARDS ${yearNumber} ATUALIZADO.`);
    } else {
      const ref = await addDoc(
        collection(db, "awardYears"),
        {
          ...data,
          createdAt: serverTimestamp(),
          createdBy: state.user.uid
        }
      );

      state.selectedAwardsYearId = ref.id;
      state.adminAwardsYearId = ref.id;
      state.adminAwardsCategoryId = null;
      showToast(`MP AWARDS ${yearNumber} CRIADO.`);
    }

    resetAwardYearForm();
    closeAwardsEditorDialog();
  } catch (error) {
    console.error("[FEATHER] Erro ao guardar edição MP Awards:", error);
    els.awardYearMessage.textContent =
      error.message || "Não foi possível guardar a edição.";
  }
});

els.awardCategoryForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!isAdmin()) return;

  const year = awardYearById(els.awardCategoryYearSelect.value);
  const name = els.awardCategoryNameInput.value.trim();

  if (!year || !name) {
    els.awardCategoryMessage.textContent = "Escolhe a edição e escreve o nome da categoria.";
    return;
  }

  try {
    const data = {
      yearId: year.id,
      name: name.slice(0, 120),
      order: Number(els.awardCategoryOrderInput.value || 0),
      voteMode:
        els.awardCategoryVoteMode.value === "manual"
          ? "manual"
          : "automatic",
      public: year.public === true,
      updatedAt: serverTimestamp(),
      updatedBy: state.user.uid
    };

    if (els.awardCategoryEditId.value) {
      const previous = awardCategoryById(els.awardCategoryEditId.value);

      await updateDoc(
        doc(db, "awardCategories", els.awardCategoryEditId.value),
        data
      );

      if (previous && previous.yearId !== year.id) {
        const movedNominees = state.awardNominees.filter(
          nominee => nominee.categoryId === previous.id
        );

        for (let i = 0; i < movedNominees.length; i += 350) {
          const batch = writeBatch(db);
          for (const nominee of movedNominees.slice(i, i + 350)) {
            batch.update(
              doc(db, "awardNominees", nominee.id),
              {
                yearId: year.id,
                public: year.public === true
              }
            );
          }
          await batch.commit();
        }
      }

      state.adminAwardsYearId = year.id;
      state.adminAwardsCategoryId = els.awardCategoryEditId.value;
      showToast("CATEGORIA ATUALIZADA.");
    } else {
      const ref = await addDoc(
        collection(db, "awardCategories"),
        {
          ...data,
          winnerNomineeId: "",
          revealed: false,
          createdAt: serverTimestamp(),
          createdBy: state.user.uid
        }
      );

      state.adminAwardsYearId = year.id;
      state.adminAwardsCategoryId = ref.id;
      showToast("CATEGORIA CRIADA.");
    }

    const categoryForSnapshot = {
      id: state.adminAwardsCategoryId,
      ...data
    };

    if (
      categoryForSnapshot.id &&
      awardCategoryVoteMode(categoryForSnapshot) === "automatic" &&
      (year.status === "closed" || year.status === "results")
    ) {
      await snapshotAutomaticAwardVotesForCategory(
        categoryForSnapshot
      );
    }

    resetAwardCategoryForm();
    closeAwardsEditorDialog();
  } catch (error) {
    console.error("[FEATHER] Erro ao guardar categoria MP Awards:", error);
    els.awardCategoryMessage.textContent =
      error.message || "Não foi possível guardar a categoria.";
  }
});

els.awardNomineeForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!isAdmin()) return;

  const category = awardCategoryById(els.awardNomineeCategorySelect.value);
  const name = els.awardNomineeNameInput.value.trim();

  if (!category || !name) {
    els.awardNomineeMessage.textContent = "Escolhe a categoria e escreve o nome do nomeado.";
    return;
  }

  const year = awardYearById(category.yearId);
  if (!year) return;

  try {
    const data = {
      yearId: year.id,
      categoryId: category.id,
      name: name.slice(0, 120),
      subtitle: els.awardNomineeSubtitleInput.value.trim().slice(0, 160),
      imageUrl: els.awardNomineeImageInput.value.trim(),
      order: Number(els.awardNomineeOrderInput.value || 0),
      manualVotes:
        awardCategoryVoteMode(category) === "manual"
          ? Math.max(
              0,
              Math.floor(
                Number(
                  els.awardNomineeManualVotesInput.value || 0
                )
              )
            )
          : awardStoredManualVotes(
              awardNomineeById(
                els.awardNomineeEditId.value
              )
            ),
      public: year.public === true,
      updatedAt: serverTimestamp(),
      updatedBy: state.user.uid
    };

    if (els.awardNomineeEditId.value) {
      await updateDoc(
        doc(db, "awardNominees", els.awardNomineeEditId.value),
        data
      );

      showToast("NOMEADO ATUALIZADO.");
    } else {
      await addDoc(
        collection(db, "awardNominees"),
        {
          ...data,
          createdAt: serverTimestamp(),
          createdBy: state.user.uid
        }
      );

      showToast("NOMEADO ADICIONADO.");
    }

    resetAwardNomineeForm();
    closeAwardsEditorDialog();
  } catch (error) {
    console.error("[FEATHER] Erro ao guardar nomeado MP Awards:", error);
    els.awardNomineeMessage.textContent =
      error.message || "Não foi possível guardar o nomeado.";
  }
});

els.loreBackLibraryBtn.addEventListener("click", closeLoreBook);
els.loreOpenBookBtn.addEventListener("click", () => startLoreBook(false));
els.loreContinueBookBtn.addEventListener("click", () => startLoreBook(true));
els.lorePrevPageBtn.addEventListener("click", () => {
  const step = window.matchMedia("(max-width: 760px)").matches ? 1 : 2;
  goToLorePage(state.lorePageIndex - step, -1, true);
});
els.loreNextPageBtn.addEventListener("click", () => {
  const step = window.matchMedia("(max-width: 760px)").matches ? 1 : 2;
  goToLorePage(state.lorePageIndex + step, 1, true);
});
els.loreTocBtn.addEventListener("click", () => els.loreTocPanel.classList.toggle("hidden"));
els.loreCloseTocBtn.addEventListener("click", () => els.loreTocPanel.classList.add("hidden"));
els.loreBookmarkBtn.addEventListener("click", () => saveLoreProgress(true));
els.loreListenBtn.addEventListener("click", () => {
  if (state.loreListening) stopLoreListening(false);
  else startLoreListening();
});
els.loreListenPlayBtn.addEventListener("click", toggleLoreSpeechPause);
els.loreListenPrevBtn.addEventListener("click", () => jumpLoreSpeech(-1));
els.loreListenNextBtn.addEventListener("click", () => jumpLoreSpeech(1));
els.loreStopListenBtn.addEventListener("click", () => stopLoreListening(false));
els.loreFontDownBtn.addEventListener("click", () => changeLoreFont((state.loreFontScale || 1) - .12));
els.loreFontResetBtn.addEventListener("click", () => changeLoreFont(1));
els.loreFontUpBtn.addEventListener("click", () => changeLoreFont((state.loreFontScale || 1) + .12));

$$('[data-lore-theme]').forEach(button => {
  button.addEventListener("click", () => {
    state.loreTheme = button.dataset.loreTheme || "paper";
    renderLorePages();
    saveLoreProgress(false);
  });
});

$$('[data-lore-rate]').forEach(button => {
  button.addEventListener("click", () => setLoreSpeechRate(Number(button.dataset.loreRate || 1)));
});

els.loreBookCancelBtn.addEventListener("click", resetLoreBookForm);
els.loreChapterCancelBtn.addEventListener("click", resetLoreChapterForm);
els.lorePronunciationCancelBtn.addEventListener("click", resetLorePronunciationForm);

els.loreBookForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!isAdmin()) return;

  const title = els.loreBookTitleInput.value.trim();
  const campaignId = els.loreBookCampaignSelect.value;
  if (!title || !campaignId) return;

  const data = {
    campaignId,
    title: title.slice(0, 100),
    subtitle: els.loreBookSubtitleInput.value.trim().slice(0, 140),
    coverUrl: els.loreBookCoverInput.value.trim(),
    summary: els.loreBookSummaryInput.value.trim().slice(0, 1200),
    status: els.loreBookStatusSelect.value || "CONCLUÍDA",
    visible: els.loreBookVisibleInput.checked,
    updatedAt: serverTimestamp(),
    updatedBy: state.user.uid
  };

  try {
    els.loreBookMessage.textContent = "A guardar livro...";
    if (els.loreBookEditId.value) {
      await updateDoc(doc(db, "loreBooks", els.loreBookEditId.value), data);
      showToast("LORE // LIVRO ATUALIZADO.");
    } else {
      await addDoc(collection(db, "loreBooks"), {...data, createdAt: serverTimestamp(), createdBy: state.user.uid});
      showToast("LORE // LIVRO CRIADO.");
    }
    resetLoreBookForm();
  } catch (error) {
    console.error("[FEATHER] Erro ao guardar livro:", error);
    els.loreBookMessage.textContent = error.message || "Não foi possível guardar o livro.";
  }
});

els.loreChapterForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!isAdmin()) return;

  const bookId = els.loreChapterBookSelect.value;
  const title = els.loreChapterTitleInput.value.trim();
  const content = els.loreChapterContentInput.value.trim();
  if (!bookId || !title || !content) return;

  const data = {
    bookId,
    order: Math.max(1, Number(els.loreChapterOrderInput.value || 1)),
    title: title.slice(0, 120),
    subtitle: els.loreChapterSubtitleInput.value.trim().slice(0, 180),
    content: content.slice(0, 160000),
    updatedAt: serverTimestamp(),
    updatedBy: state.user.uid
  };

  try {
    els.loreChapterMessage.textContent = "A guardar capítulo...";
    if (els.loreChapterEditId.value) {
      await updateDoc(doc(db, "loreChapters", els.loreChapterEditId.value), data);
      showToast("LORE // CAPÍTULO ATUALIZADO.");
    } else {
      await addDoc(collection(db, "loreChapters"), {...data, createdAt: serverTimestamp(), createdBy: state.user.uid});
      showToast("LORE // CAPÍTULO CRIADO.");
    }
    resetLoreChapterForm();
  } catch (error) {
    console.error("[FEATHER] Erro ao guardar capítulo:", error);
    els.loreChapterMessage.textContent = error.message || "Não foi possível guardar o capítulo.";
  }
});

els.lorePronunciationForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!isAdmin()) return;
  const written = els.lorePronunciationWrittenInput.value.trim();
  const spoken = els.lorePronunciationSpokenInput.value.trim();
  if (!written || !spoken) return;

  const data = {
    bookId: els.lorePronunciationBookSelect.value || "",
    written: written.slice(0, 100),
    spoken: spoken.slice(0, 160),
    updatedAt: serverTimestamp(),
    updatedBy: state.user.uid
  };

  try {
    if (els.lorePronunciationEditId.value) {
      await updateDoc(doc(db, "lorePronunciations", els.lorePronunciationEditId.value), data);
      showToast("LORE // PRONÚNCIA ATUALIZADA.");
    } else {
      await addDoc(collection(db, "lorePronunciations"), {...data, createdAt: serverTimestamp(), createdBy: state.user.uid});
      showToast("LORE // PRONÚNCIA ADICIONADA.");
    }
    resetLorePronunciationForm();
  } catch (error) {
    console.error("[FEATHER] Erro ao guardar pronúncia:", error);
    els.lorePronunciationMessage.textContent = error.message || "Não foi possível guardar a pronúncia.";
  }
});

let loreResizeTimer = null;
window.addEventListener("resize", () => {
  clearTimeout(loreResizeTimer);
  loreResizeTimer = setTimeout(() => {
    if (!state.loreReaderActive || !state.loreBookOpened) return;
    const pointer = currentLorePagePointer();
    state.lorePages = buildLorePages(state.selectedLoreBookId);
    state.lorePageIndex = loreSpreadStart(lorePageIndexForPointer(pointer, state.lorePages));
    renderLorePages();
  }, 180);
});

els.episodeCampaign.addEventListener("change", () => {
  const current = currentParticipantsFromEditor(els.episodeParticipantsEditor);
  renderParticipantEditor(els.episodeParticipantsEditor, els.episodeCampaign.value, current);
});

els.editEpisodeCampaign.addEventListener("change", () => {
  const current = currentParticipantsFromEditor(els.editEpisodeParticipantsEditor);
  renderParticipantEditor(els.editEpisodeParticipantsEditor, els.editEpisodeCampaign.value, current);
});

els.playerCancelEditBtn.addEventListener("click", resetPlayerForm);
els.characterCancelEditBtn.addEventListener("click", resetCharacterForm);

els.playerForm.addEventListener("submit", async event => {
  event.preventDefault(); if (!isAdmin()) return;
  const name = els.playerNameInput.value.trim(); if (!name) return;
  const data = {name, avatarUrl:els.playerAvatarInput.value.trim(), bannerUrl:els.playerBannerInput.value.trim(), bio:els.playerBioInput.value.trim().slice(0,500), updatedAt:serverTimestamp(), updatedBy:state.user.uid};
  try {
    if (els.playerEditId.value) await updateDoc(doc(db,"players",els.playerEditId.value), data);
    else await addDoc(collection(db,"players"), {...data, createdAt:serverTimestamp(), createdBy:state.user.uid});
    resetPlayerForm(); showToast("PLAYER GUARDADO.");
  } catch(error) { console.error(error); els.playerFormMessage.textContent = error.message || "Não foi possível guardar o player."; }
});

els.characterForm.addEventListener("submit", async event => {
  event.preventDefault(); if (!isAdmin()) return;
  const name = els.characterNameInput.value.trim(); const playerId = els.characterPlayerSelect.value; const campaignId = els.characterCampaignSelect.value;
  if (!name || !playerId || !campaignId) { els.characterFormMessage.textContent = "Preenche nome, player e arquivo."; return; }
  const data = {name, playerId, campaignId, imageUrl:els.characterImageInput.value.trim(), description:els.characterDescriptionInput.value.trim().slice(0,700), updatedAt:serverTimestamp(), updatedBy:state.user.uid};
  try {
    if (els.characterEditId.value) await updateDoc(doc(db,"characters",els.characterEditId.value), data);
    else await addDoc(collection(db,"characters"), {...data, createdAt:serverTimestamp(), createdBy:state.user.uid});
    resetCharacterForm(); showToast("PERSONAGEM GUARDADA.");
  } catch(error) { console.error(error); els.characterFormMessage.textContent = error.message || "Não foi possível guardar a personagem."; }
});



els.spotifyLoginBtn.addEventListener("click", spotifyLogin);
els.spotifyLogoutBtn.addEventListener("click", spotifyLogout);

els.lofiPlayBtn.addEventListener("click", spotifyTogglePlay);
els.lofiPrevBtn.addEventListener("click", spotifyPrevious);
els.lofiNextBtn.addEventListener("click", spotifyNext);
els.lofiRandomBtn.addEventListener("click", spotifyToggleShuffle);
els.lofiLoopBtn.addEventListener("click", spotifyToggleRepeat);
els.lofiMuteBtn.addEventListener("click", toggleSpotifyMute);

els.lofiVolumeSlider.addEventListener("input", event => {
  setSpotifyVolume(Number(event.target.value) / 100);
});

els.lofiCancelEditBtn.addEventListener("click", resetLofiForm);

els.lofiForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!isAdmin()) return;

  const campaignId = els.lofiCampaignSelect.value;
  const name = els.lofiNameInput.value.trim();
  const spotifyUrl = normalizeSpotifyUrl(els.lofiSpotifyUrlInput.value, "playlist");

  if (!campaignId || !name || !spotifyUrl) {
    els.lofiFormMessage.textContent = "Escolhe o RPG, dá um nome à estação e usa um link válido de playlist Spotify.";
    return;
  }

  const data = {
    campaignId,
    name: name.slice(0, 80),
    spotifyUrl,
    coverUrl: els.lofiCoverUrlInput.value.trim(),
    backgroundUrl: els.lofiBackgroundUrlInput.value.trim(),
    description: els.lofiDescriptionInput.value.trim().slice(0, 500),
    updatedAt: serverTimestamp(),
    updatedBy: state.user.uid
  };

  try {
    els.lofiFormMessage.textContent = els.lofiEditId.value ? "A guardar estação..." : "A criar estação...";

    if (els.lofiEditId.value) {
      await updateDoc(doc(db, "lofiPlaylists", els.lofiEditId.value), data);
      showToast("LOFI // ESTAÇÃO ATUALIZADA.");
    } else {
      await addDoc(collection(db, "lofiPlaylists"), {
        ...data,
        createdAt: serverTimestamp(),
        createdBy: state.user.uid
      });
      showToast("LOFI // ESTAÇÃO CRIADA.");
    }

    resetLofiForm();
  } catch (error) {
    console.error("[FEATHER] Erro ao guardar estação:", error);
    els.lofiFormMessage.textContent = error.message || "Não foi possível guardar a estação.";
  }
});

els.newsCancelEditBtn.addEventListener("click", resetNewsForm);

els.newsForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!isAdmin()) return;

  const title = els.newsTitleInput.value.trim();
  const body = els.newsBodyInput.value.trim();

  if (!title || !body) {
    els.newsFormMessage.textContent = "Preenche o título e o comunicado.";
    return;
  }

  const data = {
    category: normalizeNewsCategory(els.newsCategory.value),
    campaignId: els.newsCampaign.value || "",
    title: title.slice(0, 120),
    imageUrl: els.newsImageUrl.value.trim(),
    body: body.slice(0, 5000),
    linkUrl: els.newsLinkUrl.value.trim(),
    featured: els.newsFeaturedInput.checked,
    updatedAt: serverTimestamp(),
    updatedBy: state.user.uid
  };

  try {
    els.newsFormMessage.textContent =
      els.newsEditId.value ? "A guardar alterações..." : "A publicar novidade...";

    if (els.newsEditId.value) {
      await updateDoc(
        doc(db, "news", els.newsEditId.value),
        data
      );

      showToast("NOVIDADE ATUALIZADA.");
    } else {
      await addDoc(
        collection(db, "news"),
        {
          ...data,
          publishedAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          createdBy: state.user.uid
        }
      );

      showToast("NOVIDADE PUBLICADA.");
    }

    resetNewsForm();
  } catch (error) {
    console.error("[FEATHER] Erro ao guardar novidade:", error);
    els.newsFormMessage.textContent =
      error.message || "Não foi possível guardar a novidade.";
  }
});

els.showAllUsersBtn.addEventListener("click", () => {
  state.showAllUsers =
    !state.showAllUsers;

  renderAccessList();
});

els.campaignForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!isAdmin()) return;

  const code =
    normalizeCode(
      $("#campaignCodeInput").value
    );

  const title =
    $("#campaignTitleInput")
      .value
      .trim();

  if (!code || !title) {
    els.campaignMessage.textContent =
      "Preenche o código e o nome do arquivo.";
    return;
  }

  try {
    els.campaignMessage.textContent =
      "A criar arquivo...";

    const ref =
      await addDoc(
        collection(db, "campaigns"),
        {
          code,
          title,
          description:
            $("#campaignDescriptionInput")
              .value
              .trim(),
          coverUrl:
            els.campaignCoverUrl
              .value
              .trim(),
          visible:
            els.campaignVisible.checked,
          createdAt:
            serverTimestamp(),
          createdBy:
            state.user.uid
        }
      );

    state.selectedCampaignId =
      ref.id;

    els.campaignForm.reset();
    els.campaignVisible.checked = true;
    els.campaignMessage.textContent = "";

    showToast(
      `ARQUIVO ${code} CRIADO.`
    );

    activateAdminSection("archives");
  } catch (error) {
    console.error(
      "[FEATHER] Erro ao criar arquivo:",
      error
    );

    els.campaignMessage.textContent =
      error.message ||
      "Não foi possível criar o arquivo.";
  }
});

els.episodeForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!isAdmin()) return;

  if (!els.episodeCampaign.value) {
    els.episodeMessage.textContent =
      "Cria primeiro um arquivo.";
    return;
  }

  try {
    els.episodeMessage.textContent =
      "A publicar registo...";

    await addDoc(
      collection(db, "episodes"),
      {
        campaignId:
          els.episodeCampaign.value,
        number:
          Number($("#episodeNumber").value),
        title:
          $("#episodeTitleInput")
            .value
            .trim(),
        date:
          $("#episodeDate").value,
        duration:
          $("#episodeDuration")
            .value
            .trim(),
        status:
          $("#episodeStatus").value,
        imageUrl:
          els.episodeImageUrl
            .value
            .trim(),
        youtubeUrl:
          els.episodeYoutubeUrl
            .value
            .trim(),
        synopsis:
          $("#episodeSynopsis")
            .value
            .trim(),
        recap:
          els.episodeRecap
            .value
            .trim(),
        participants:
          currentParticipantsFromEditor(els.episodeParticipantsEditor),
        createdAt:
          serverTimestamp(),
        createdBy:
          state.user.uid
      }
    );

    els.episodeForm.reset();
    renderAdminCampaignOptions();
    renderParticipantEditor(els.episodeParticipantsEditor, els.episodeCampaign.value, []);
    els.episodeMessage.textContent = "";

    showToast(
      "NOVO REGISTO PUBLICADO."
    );

    activateAdminSection("episodes");
  } catch (error) {
    console.error(
      "[FEATHER] Erro ao publicar episódio:",
      error
    );

    els.episodeMessage.textContent =
      error.message ||
      "Não foi possível publicar o episódio.";
  }
});

els.editEpisodeForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!isAdmin()) return;

  const episodeId =
    els.editEpisodeId.value;

  const current =
    state.episodes.find(
      item => item.id === episodeId
    );

  if (!current) {
    els.editEpisodeMessage.textContent =
      "O episódio já não existe.";
    return;
  }

  try {
    els.editEpisodeMessage.textContent =
      "A guardar alterações...";

    await updateDoc(
      doc(db, "episodes", episodeId),
      {
        campaignId:
          els.editEpisodeCampaign.value,
        number:
          Number(
            els.editEpisodeNumber.value
          ),
        title:
          els.editEpisodeName
            .value
            .trim(),
        date:
          els.editEpisodeDate.value,
        duration:
          els.editEpisodeDuration
            .value
            .trim(),
        status:
          els.editEpisodeStatus.value,
        synopsis:
          els.editEpisodeSynopsis
            .value
            .trim(),
        recap:
          els.editEpisodeRecap
            .value
            .trim(),
        imageUrl:
          els.editEpisodeImageUrl
            .value
            .trim(),
        youtubeUrl:
          els.editEpisodeYoutubeUrl
            .value
            .trim(),
        participants:
          currentParticipantsFromEditor(els.editEpisodeParticipantsEditor),
        updatedAt:
          serverTimestamp(),
        updatedBy:
          state.user.uid
      }
    );

    els.editEpisodeMessage.textContent = "";
    closeModal(els.editEpisodeModal);

    showToast(
      "EPISÓDIO ATUALIZADO."
    );
  } catch (error) {
    console.error(
      "[FEATHER] Erro ao editar episódio:",
      error
    );

    els.editEpisodeMessage.textContent =
      error.message ||
      "Não foi possível guardar as alterações.";
  }
});

function startPublicListeners() {
  startAwardsDataListeners();

  onSnapshot(
    collection(db, "campaigns"),
    snapshot => {
      state.campaigns =
        snapshot.docs.map(
          item => ({
            id: item.id,
            ...item.data()
          })
        );

      state.campaigns.sort(
        (a,b) =>
          (a.title || "")
            .localeCompare(
              b.title || "",
              "pt"
            )
      );

      renderAll();
    },
    error => {
      console.error(
        "[FEATHER] Erro ao ler arquivos:",
        error
      );
    }
  );

  onSnapshot(
    collection(db, "episodes"),
    snapshot => {
      state.episodes =
        snapshot.docs.map(
          item => ({
            id: item.id,
            ...item.data()
          })
        );

      renderAll();
    },
    error => {
      console.error(
        "[FEATHER] Erro ao ler episódios:",
        error
      );
    }
  );

  onSnapshot(
    collection(db, "players"),
    snapshot => {
      state.players = snapshot.docs.map(item => ({id:item.id, ...item.data()}));
      state.players.sort((a,b)=>(a.name||"").localeCompare(b.name||"","pt"));
      renderAll();
      refreshCreateParticipantEditor();
    },
    error => console.error("[FEATHER] Erro ao ler players:", error)
  );

  onSnapshot(
    collection(db, "characters"),
    snapshot => {
      state.characters = snapshot.docs.map(item => ({id:item.id, ...item.data()}));
      state.characters.sort((a,b)=>(a.name||"").localeCompare(b.name||"","pt"));
      renderAll();
      refreshCreateParticipantEditor();
    },
    error => console.error("[FEATHER] Erro ao ler personagens:", error)
  );

  onSnapshot(
    collection(db, "loreBooks"),
    snapshot => {
      state.loreBooks = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
      renderAll();
    },
    error => console.error("[FEATHER] Erro ao ler livros Lore:", error)
  );

  onSnapshot(
    collection(db, "loreChapters"),
    snapshot => {
      state.loreChapters = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
      renderAll();
    },
    error => console.error("[FEATHER] Erro ao ler capítulos Lore:", error)
  );

  onSnapshot(
    collection(db, "lorePronunciations"),
    snapshot => {
      state.lorePronunciations = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
      renderAll();
    },
    error => console.error("[FEATHER] Erro ao ler pronúncias Lore:", error)
  );

  onSnapshot(
    collection(db, "lofiPlaylists"),
    snapshot => {
      const previousSelected = state.selectedLofiPlaylistId;

      state.lofiPlaylists = snapshot.docs.map(item => ({
        id: item.id,
        ...item.data()
      }));

      ensureLofiSelection();

      renderAll();
    },
    error => {
      console.error(
        "[FEATHER] Erro ao ler Feather Lofi:",
        error
      );
    }
  );

  onSnapshot(
    collection(db, "news"),
    snapshot => {
      state.news = snapshot.docs.map(item => ({
        id: item.id,
        ...item.data()
      }));

      renderAll();
    },
    error => {
      console.error(
        "[FEATHER] Erro ao ler novidades:",
        error
      );
    }
  );

  onSnapshot(
    collection(db, "ratings"),
    snapshot => {
      state.ratings =
        snapshot.docs.map(
          item => ({
            id: item.id,
            ...item.data()
          })
        );

      renderAll();
    },
    error => {
      console.error(
        "[FEATHER] Erro ao ler avaliações:",
        error
      );
    }
  );
}

if (configured()) {
  switchView("archive");
  startPublicListeners();

  // Spotify OAuth callback is independent from Firebase auth.
handleSpotifyOAuthCallback().then(async handled => {
  if (handled && sessionStorage.getItem(SPOTIFY_RETURN_VIEW_KEY) === "lofi") {
    sessionStorage.removeItem(SPOTIFY_RETURN_VIEW_KEY);
    switchView("lofi");
  }
  if (readSpotifyToken()) {
    await spotifyLoadAccount();
    updateSpotifyAuthUi();
    initSpotifyPlayer();
  } else {
    updateSpotifyAuthUi();
    setSpotifyControlsEnabled(false);
  }
});

onAuthStateChanged(auth, user => {
    state.user = user;
    state.profile = null;
    arcade.authChanged();

    startLoreProgressListener(user);
    startAwardVotesListener();
    renderAll();
    startProfileListener(user);
  });
} else {
  renderAll();

  showToast(
    "SITE EM MODO DE CONFIGURAÇÃO // Preenche firebase-config.js"
  );
}


// Atualiza automaticamente os badges NEW EP quando passam as 2 horas.
setInterval(() => {
  renderCampaignNav();
  renderArchive();
  renderLatestNews();
  renderNewsView();
  renderRankings();
}, 60 * 1000);
