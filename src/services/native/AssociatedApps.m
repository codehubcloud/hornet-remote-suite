#import <AppKit/AppKit.h>
int main(int argc,const char**argv){@autoreleasepool{
 if(argc<3)return 1;NSString*op=@(argv[1]);NSURL*file=[NSURL fileURLWithPath:@(argv[2])];
 NSArray<NSURL*>*apps=[[NSWorkspace sharedWorkspace] URLsForApplicationsToOpenURL:file];
 if([op isEqualToString:@"list"]){NSMutableArray*items=[NSMutableArray array];for(NSURL*url in apps){NSBundle*b=[NSBundle bundleWithURL:url];NSString*name=[b objectForInfoDictionaryKey:@"CFBundleDisplayName"]?:[b objectForInfoDictionaryKey:@"CFBundleName"]?:url.lastPathComponent;[items addObject:@{@"id":url.path,@"name":name}];}NSData*json=[NSJSONSerialization dataWithJSONObject:@{@"apps":items} options:0 error:nil];fwrite(json.bytes,1,json.length,stdout);return 0;}
 if(argc!=4||![op isEqualToString:@"open"])return 1;NSURL*chosen=nil;for(NSURL*url in apps)if([url.path isEqualToString:@(argv[3])]){chosen=url;break;}if(!chosen)return 1;
 __block BOOL done=NO;__block BOOL success=NO;[[NSWorkspace sharedWorkspace] openURLs:@[file] withApplicationAtURL:chosen configuration:[NSWorkspaceOpenConfiguration configuration] completionHandler:^(NSRunningApplication*app,NSError*error){success=app!=nil&&error==nil;done=YES;}];
 NSDate*deadline=[NSDate dateWithTimeIntervalSinceNow:20];while(!done&&[deadline timeIntervalSinceNow]>0)[[NSRunLoop currentRunLoop] runUntilDate:[NSDate dateWithTimeIntervalSinceNow:0.01]];if(success)printf("{\"completed\":true}\n");return success?0:1;
}}
