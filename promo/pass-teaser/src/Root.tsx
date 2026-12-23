import { Composition } from 'remotion'
import { Teaser, TOTAL } from './Teaser'
import { SSHTeaser, SSH_TOTAL } from './SSHTeaser'
import { LaunchAd, AD_TOTAL } from './LaunchAd'
import { LaunchTeaser, LAUNCH_TOTAL } from './LaunchTeaser'
import { PQExplainer, PQ_TOTAL } from './PQExplainer'

/** Same edit in two shapes: 16:9 for YouTube and the site, 9:16 for Shorts, Reels and TikTok. */
export const Root = () => (
  <>
    <Composition id="Teaser" component={Teaser} width={1920} height={1080} fps={30} durationInFrames={Math.round(TOTAL * 30)} />
    <Composition id="SSHTeaser" component={SSHTeaser} width={1920} height={1080} fps={30} durationInFrames={Math.round(SSH_TOTAL * 30)} />
    <Composition id="SSHTeaserVertical" component={SSHTeaser} width={1080} height={1920} fps={30} durationInFrames={Math.round(SSH_TOTAL * 30)} />
    <Composition id="TeaserVertical" component={Teaser} width={1080} height={1920} fps={30} durationInFrames={Math.round(TOTAL * 30)} />
    <Composition id="PQExplainer" component={PQExplainer} width={1920} height={1080} fps={30} durationInFrames={Math.round(PQ_TOTAL * 30)} />
    <Composition id="PQExplainerVertical" component={PQExplainer} width={1080} height={1920} fps={30} durationInFrames={Math.round(PQ_TOTAL * 30)} />
    <Composition id="LaunchAd" component={LaunchAd} width={1920} height={1080} fps={30} durationInFrames={Math.round(AD_TOTAL * 30)} />
    <Composition id="LaunchAdVertical" component={LaunchAd} width={1080} height={1920} fps={30} durationInFrames={Math.round(AD_TOTAL * 30)} />
    <Composition id="LaunchTeaser" component={LaunchTeaser} width={1920} height={1080} fps={30} durationInFrames={Math.round(LAUNCH_TOTAL * 30)} />
    <Composition id="LaunchTeaserVertical" component={LaunchTeaser} width={1080} height={1920} fps={30} durationInFrames={Math.round(LAUNCH_TOTAL * 30)} />
  </>
)
