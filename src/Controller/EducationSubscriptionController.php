<?php
namespace Hooey\CommunityInfo\Controller;
use Carbon\Carbon;
use Flarum\Http\RequestUtil;
use Flarum\Settings\SettingsRepositoryInterface;
use Illuminate\Database\Capsule\Manager as DB;
use Illuminate\Support\Arr;
use Laminas\Diactoros\Response\JsonResponse;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\RequestHandlerInterface;
/**
 * Education (学位/入学) reminder subscriptions.
 * GET    /api/hooey/education-subscriptions            my subscriptions + matches
 * POST   /api/hooey/education-subscriptions            {keyword, stage}
 * POST   /api/hooey/education-subscriptions/{id}/delete  unsubscribe
 * Matches are computed from the already-cached official education
 * feeds (same cache the info page uses); the info/marquee payload
 * itself is unchanged and stays guest-cacheable.
 */
class EducationSubscriptionController implements RequestHandlerInterface
{
    public const STAGES = ['全部', '幼儿园', '小学', '初中', '高中', '大学'];
    private const STAGE_WORDS = [
        '幼儿园' => ['幼儿园', '幼儿', '学前'],
        '小学' => ['小学', '义务教育'],
        '初中' => ['初中', '中考', '中招', '义务教育'],
        '高中' => ['高中', '高考', '中招'],
        '大学' => ['大学', '高校', '高等教育', '高招', '高考'],
    ];
    public function __construct(private SettingsRepositoryInterface $settings) {}
    private function enabled(): bool
    {
        $v = $this->settings->get('leungking-community-info.education_subscribe_enabled', '1');
        return $v === null || (string) $v !== '0';
    }
    private function error(string $d, int $s): JsonResponse
    {
        return new JsonResponse(['errors' => [['detail' => $d]]], $s);
    }
    public function handle(ServerRequestInterface $request): ResponseInterface
    {
        $actor = RequestUtil::getActor($request);
        $path = $request->getUri()->getPath();
        if (! $this->enabled()) {
            return new JsonResponse(['data' => ['enabled' => false, 'logged_in' => ! $actor->isGuest(), 'subscriptions' => [], 'matches' => []]]);
        }
        if ($actor->isGuest()) {
            if ($request->getMethod() !== 'GET') return $this->error('请先登录。', 403);
            return new JsonResponse(['data' => ['enabled' => true, 'logged_in' => false, 'subscriptions' => [], 'matches' => []]]);
        }
        if (! DB::schema()->hasTable('hooey_education_subscriptions')) {
            return $this->error('订阅表未就绪。', 503);
        }
        $body = $request->getParsedBody();
        $body = is_array($body) ? $body : [];
        if (str_ends_with($path, '/delete')) {
            $id = (int) Arr::get($request->getAttribute('routeParameters'), 'id');
            DB::table('hooey_education_subscriptions')->where('id', $id)->where('user_id', (int) $actor->id)->delete();
            return new JsonResponse(['data' => $this->payload((int) $actor->id)]);
        }
        if ($request->getMethod() === 'POST') {
            $keyword = trim((string) ($body['keyword'] ?? ''));
            $stage = trim((string) ($body['stage'] ?? '全部'));
            if (! in_array($stage, self::STAGES, true)) return $this->error('学段不正确。', 422);
            if ($keyword === '' && $stage === '全部') return $this->error('请填写关键词或选择学段。', 422);
            if (mb_strlen($keyword) > 100) return $this->error('关键词太长。', 422);
            $count = DB::table('hooey_education_subscriptions')->where('user_id', (int) $actor->id)->count();
            $exists = DB::table('hooey_education_subscriptions')->where('user_id', (int) $actor->id)
                ->where('keyword', $keyword)->where('stage', $stage)->exists();
            if (! $exists && $count >= 20) return $this->error('最多订阅 20 条。', 422);
            DB::table('hooey_education_subscriptions')->insertOrIgnore([
                'user_id' => (int) $actor->id, 'keyword' => $keyword, 'stage' => $stage,
                'created_at' => Carbon::now('UTC')->toDateTimeString(),
                'updated_at' => Carbon::now('UTC')->toDateTimeString(),
            ]);
            return new JsonResponse(['data' => $this->payload((int) $actor->id)]);
        }
        return new JsonResponse(['data' => $this->payload((int) $actor->id)]);
    }
    private function payload(int $userId): array
    {
        $subs = DB::table('hooey_education_subscriptions')->where('user_id', $userId)
            ->orderBy('id')->get(['id', 'keyword', 'stage'])
            ->map(fn ($r) => ['id' => (int) $r->id, 'keyword' => (string) $r->keyword, 'stage' => (string) $r->stage])->all();
        return ['enabled' => true, 'logged_in' => true, 'stages' => self::STAGES,
            'subscriptions' => $subs, 'matches' => $this->matches($subs)];
    }
    /** Education items from the cached official feeds that match any subscription. */
    private function matches(array $subs): array
    {
        if ($subs === []) return [];
        $dir = dirname(__DIR__, 5).'/storage/community-info';
        $files = glob($dir.'/feeds*.json') ?: [];
        if ($files === []) return [];
        usort($files, fn ($a, $b) => filemtime($b) <=> filemtime($a));
        $groups = json_decode((string) @file_get_contents($files[0]), true);
        if (! is_array($groups)) return [];
        $out = [];
        foreach ($groups as $g) {
            if (! in_array($g['label'] ?? '', ['教育局', '广东教育厅'], true)) continue;
            foreach (($g['items'] ?? []) as $it) {
                $title = (string) ($it['title'] ?? '');
                if ($title === '') continue;
                foreach ($subs as $sub) {
                    if ($this->matchesOne($title, $sub)) {
                        $out[] = ['title' => $title, 'url' => (string) ($it['url'] ?? ''),
                            'date' => (string) ($it['date'] ?? ''), 'source' => (string) ($g['source'] ?? ''),
                            'keyword' => $sub['keyword'], 'stage' => $sub['stage']];
                        break;
                    }
                }
            }
        }
        usort($out, fn ($a, $b) => strcmp($b['date'], $a['date']));
        return $out;
    }
    public static function matchesOne(string $title, array $sub): bool
    {
        $keyword = trim((string) ($sub['keyword'] ?? ''));
        $stage = (string) ($sub['stage'] ?? '全部');
        if ($keyword !== '' && ! str_contains($title, $keyword)) return false;
        if ($stage !== '全部') {
            $hit = false;
            foreach (self::STAGE_WORDS[$stage] ?? [$stage] as $w) {
                if (str_contains($title, $w)) { $hit = true; break; }
            }
            if (! $hit) return false;
        }
        return $keyword !== '' || $stage !== '全部';
    }
}
