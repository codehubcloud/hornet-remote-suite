#include <gio/gio.h>
#include <gio/gdesktopappinfo.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>
#include <fcntl.h>
static void string(const char *text){putchar('"');for(const unsigned char*p=(const unsigned char*)text;*p;p++){if(*p=='"'||*p=='\\')printf("\\%c",*p);else if(*p<32)printf("\\u%04x",*p);else putchar(*p);}putchar('"');}
int main(int argc,char **argv){
 if(argc<3)return 1;
 gboolean uncertain=FALSE;char *type=g_content_type_guess(argv[2],NULL,0,&uncertain);if(!type)return 1;
 GList *apps=g_app_info_get_all_for_type(type);g_free(type);
 if(strcmp(argv[1],"list")==0){printf("{\"apps\":[");int count=0;for(GList*p=apps;p;p=p->next){GAppInfo*a=p->data;const char*id=g_app_info_get_id(a);if(!id||!g_app_info_should_show(a)||(!g_app_info_supports_files(a)&&!g_app_info_supports_uris(a)))continue;if(count++)putchar(',');printf("{\"id\":");string(id);printf(",\"name\":");string(g_app_info_get_display_name(a));putchar('}');}printf("]}\n");g_list_free_full(apps,g_object_unref);return 0;}
 /* A long-running editor must not retain the helper's IPC pipes or mix its
    console output into the JSON response. Keep only our saved output FD. */
 int output=fcntl(STDOUT_FILENO,F_DUPFD_CLOEXEC,3),nullfd=open("/dev/null",O_RDWR|O_CLOEXEC);
 if(output<0||nullfd<0){g_list_free_full(apps,g_object_unref);return 1;}
 for(int fd=0;fd<3;fd++)if(dup2(nullfd,fd)<0)return 1;
 close(nullfd);
 int result=1;if(argc==4&&strcmp(argv[1],"open")==0){for(GList*p=apps;p;p=p->next){GAppInfo*a=p->data;if(g_strcmp0(g_app_info_get_id(a),argv[3]))continue;GFile*file=g_file_new_for_path(argv[2]);GList files={file,NULL,NULL};GError*error=NULL;result=g_app_info_launch(a,&files,NULL,&error)?0:1;if(error)g_error_free(error);g_object_unref(file);break;}}
 if(dup2(output,STDOUT_FILENO)<0)return 1;close(output);
 g_list_free_full(apps,g_object_unref);if(!result)printf("{\"completed\":true}\n");return result;
}
